"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executeAssistant = exports.prepareChat = void 0;
exports.executeAssistantStream = executeAssistantStream;
const prisma_1 = require("../../config/prisma");
const config_1 = require("../../config");
const errors_1 = require("../../common/errors");
const crypto_1 = require("../../common/utils/crypto");
const registry_1 = require("./registry");
const messages_service_1 = require("../messages/messages.service");
const usage_service_1 = require("../usage/usage.service");
const getUserLimits = async (userId) => {
    const limits = await prisma_1.prisma.aIUserLimit.findUnique({ where: { userId } });
    if (limits) {
        return limits;
    }
    return prisma_1.prisma.aIUserLimit.create({
        data: {
            userId,
            dailyTokenLimit: config_1.DEFAULT_DAILY_TOKEN_LIMIT,
            monthlyTokenLimit: config_1.DEFAULT_MONTHLY_TOKEN_LIMIT,
            maxMessageLength: config_1.DEFAULT_MAX_MESSAGE_LENGTH,
            maxHistorySize: config_1.DEFAULT_MAX_HISTORY_SIZE,
            maxOutputTokens: config_1.DEFAULT_MAX_OUTPUT_TOKENS,
            concurrentRequests: config_1.DEFAULT_CONCURRENT_REQUESTS
        }
    });
};
const resolveChatModel = async (userId, userRole, modelId) => {
    const modelRecord = modelId
        ? await prisma_1.prisma.aIModel.findUnique({ where: { id: modelId }, include: { provider: true } })
        : await prisma_1.prisma.aIModel.findFirst({
            where: { enabled: true, visibility: 'PUBLIC', provider: { enabled: true } },
            orderBy: { createdAt: 'asc' },
            take: 1,
            include: { provider: true }
        });
    if (!modelRecord) {
        throw errors_1.errors.badRequest('Requested model is not available');
    }
    const provider = modelRecord.provider;
    if (!provider || !provider.enabled) {
        throw errors_1.errors.badRequest('Requested model provider is not available');
    }
    const isAdmin = userRole === 'ADMIN';
    const allowed = modelRecord.visibility === 'PUBLIC' || isAdmin;
    if (!allowed) {
        throw errors_1.errors.forbidden('Model is not accessible for the current user');
    }
    const pricing = {
        inputPer1M: Number(modelRecord.inputPricePer1M ?? 0),
        outputPer1M: Number(modelRecord.outputPricePer1M ?? 0)
    };
    const providerApiKey = (0, crypto_1.decryptSecret)(provider.apiKeyEnc);
    return {
        providerId: provider.id,
        providerType: provider.type,
        providerApiKey,
        providerBaseUrl: provider.baseUrl ?? undefined,
        providerTimeoutMs: undefined,
        modelId: modelRecord.modelId,
        pricing
    };
};
const checkQuota = async (userId, limits) => {
    await (0, usage_service_1.checkUserQuota)(userId, limits);
};
const estimateCost = (usage, pricing) => {
    if (!usage) {
        return 0;
    }
    const inputCost = (usage.promptTokens * (pricing.inputPer1M ?? 0)) / 1_000_000;
    const outputCost = (usage.completionTokens * (pricing.outputPer1M ?? 0)) / 1_000_000;
    return inputCost + outputCost;
};
const buildProviderMessages = (history, newMessage, maxHistorySize) => {
    const mapped = history
        .map((m) => ({
        role: (m.role === 'ASSISTANT' ? 'assistant' : 'user'),
        content: m.content
    }))
        .slice(-Math.max(2, maxHistorySize));
    const messages = [...mapped, { role: 'user', content: newMessage }];
    return messages.slice(-Math.max(2, maxHistorySize));
};
const providerRequestCounts = new Map();
const acquireProviderRequest = (userId, limit) => {
    const current = providerRequestCounts.get(userId) ?? 0;
    if (current >= limit) {
        throw errors_1.errors.quotaExceeded('Concurrent request limit reached');
    }
    providerRequestCounts.set(userId, current + 1);
};
const releaseProviderRequest = (userId) => {
    const current = providerRequestCounts.get(userId) ?? 0;
    if (current <= 1) {
        providerRequestCounts.delete(userId);
        return;
    }
    providerRequestCounts.set(userId, current - 1);
};
const prepareChat = async (input) => {
    const limits = await getUserLimits(input.userId);
    if (input.message.length > limits.maxMessageLength) {
        throw errors_1.errors.badRequest('Message exceeds maximum allowed length');
    }
    const resolved = await resolveChatModel(input.userId, input.userRole, input.modelId);
    await checkQuota(input.userId, { dailyTokenLimit: limits.dailyTokenLimit, monthlyTokenLimit: limits.monthlyTokenLimit });
    acquireProviderRequest(input.userId, limits.concurrentRequests);
    let conversationId;
    let userMessageId;
    if (input.conversationId) {
        const existing = await prisma_1.prisma.aIConversation.findFirst({
            where: { id: input.conversationId, userId: input.userId, deletedAt: null }
        });
        if (!existing) {
            releaseProviderRequest(input.userId);
            throw errors_1.errors.notFound('Conversation not found');
        }
        conversationId = existing.id;
        const userMessage = await (0, messages_service_1.persistUserMessage)(conversationId, input.message, resolved);
        userMessageId = userMessage.id;
    }
    else {
        const created = await prisma_1.prisma.aIConversation.create({ data: { userId: input.userId, title: input.message.slice(0, 60) } });
        conversationId = created.id;
        const userMessage = await (0, messages_service_1.persistUserMessage)(conversationId, input.message, resolved);
        userMessageId = userMessage.id;
    }
    const history = await prisma_1.prisma.aIMessage.findMany({
        where: { conversationId, role: { in: ['USER', 'ASSISTANT'] } },
        orderBy: { index: 'asc' }
    });
    const messages = buildProviderMessages(history, input.message, limits.maxHistorySize);
    const maxTokens = typeof limits.maxOutputTokens === 'number' ? limits.maxOutputTokens : config_1.DEFAULT_MAX_OUTPUT_TOKENS;
    return {
        userId: input.userId,
        userMessageId,
        conversationId,
        providerId: resolved.providerId,
        providerType: resolved.providerType,
        providerApiKey: resolved.providerApiKey,
        providerBaseUrl: resolved.providerBaseUrl,
        providerTimeoutMs: resolved.providerTimeoutMs,
        modelId: resolved.modelId,
        pricing: resolved.pricing,
        messages,
        maxTokens
    };
};
exports.prepareChat = prepareChat;
const executeAssistant = async (ctx) => {
    try {
        const provider = registry_1.defaultProviderRegistry.resolve({
            providerId: ctx.providerId,
            type: ctx.providerType,
            apiKey: ctx.providerApiKey,
            baseUrl: ctx.providerBaseUrl,
            modelId: ctx.modelId,
            timeoutMs: ctx.providerTimeoutMs
        });
        const result = await provider.complete({
            providerId: ctx.providerId,
            modelId: ctx.modelId,
            messages: ctx.messages,
            maxTokens: ctx.maxTokens,
            temperature: 0.7
        });
        const content = result.content ?? '';
        const assistantMessage = await (0, messages_service_1.persistAssistantMessage)(ctx.conversationId, ctx, content, result.usage);
        return {
            conversationId: ctx.conversationId,
            assistantMessageId: assistantMessage.id,
            content,
            usage: result.usage,
            costUsd: estimateCost(result.usage, ctx.pricing),
            modelId: ctx.modelId,
            providerId: ctx.providerId
        };
    }
    finally {
        releaseProviderRequest(ctx.userId);
    }
};
exports.executeAssistant = executeAssistant;
const executeAssistantStreamInner = async function* (ctx) {
    const provider = registry_1.defaultProviderRegistry.resolve({
        providerId: ctx.providerId,
        type: ctx.providerType,
        apiKey: ctx.providerApiKey,
        baseUrl: ctx.providerBaseUrl,
        modelId: ctx.modelId,
        timeoutMs: ctx.providerTimeoutMs
    });
    const stream = provider.stream({
        providerId: ctx.providerId,
        modelId: ctx.modelId,
        messages: ctx.messages,
        maxTokens: ctx.maxTokens,
        temperature: 0.7
    });
    let content = '';
    let usage;
    let finishReason;
    let messageId = '';
    let error;
    for await (const event of stream) {
        if (event.type === 'error') {
            error = event;
            break;
        }
        if (event.type === 'message_start') {
            messageId = event.messageId;
            yield event;
        }
        if (event.type === 'content_delta') {
            content += event.delta;
            yield event;
        }
        if (event.type === 'message_complete') {
            finishReason = event.finishReason;
            usage = event.usage;
        }
        if (event.type === 'usage') {
            usage = event.usage;
        }
    }
    if (error) {
        yield error;
        return;
    }
    const assistantMessage = await (0, messages_service_1.persistAssistantMessage)(ctx.conversationId, ctx, content, usage);
    yield {
        type: 'message_complete',
        messageId,
        finishReason,
        usage
    };
    if (usage) {
        yield { type: 'usage', usage };
    }
};
async function* executeAssistantStream(ctx) {
    try {
        yield* executeAssistantStreamInner(ctx);
    }
    finally {
        releaseProviderRequest(ctx.userId);
    }
}
//# sourceMappingURL=chat.service.js.map