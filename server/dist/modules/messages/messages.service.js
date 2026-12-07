"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listMessagesForUser = exports.persistAssistantMessage = exports.persistUserMessage = void 0;
const prisma_1 = require("../../config/prisma");
const errors_1 = require("../../common/errors");
const estimateCost = (usage, pricing) => {
    if (!usage) {
        return 0;
    }
    const inputCost = (usage.promptTokens * (pricing.inputPer1M ?? 0)) / 1_000_000;
    const outputCost = (usage.completionTokens * (pricing.outputPer1M ?? 0)) / 1_000_000;
    return inputCost + outputCost;
};
const persistUserMessage = async (conversationId, content, resolved) => {
    const userMessage = await prisma_1.prisma.aIMessage.create({
        data: {
            conversationId,
            role: 'USER',
            content,
            modelId: resolved.modelId,
            providerId: resolved.providerId,
            tokens: 0,
            cost: 0,
            index: (await prisma_1.prisma.aIMessage.count({ where: { conversationId } })) + 1
        }
    });
    return userMessage;
};
exports.persistUserMessage = persistUserMessage;
const persistAssistantMessage = async (conversationId, ctx, content, usage) => {
    const costUsd = estimateCost(usage, ctx.pricing);
    const assistantMessage = await prisma_1.prisma.aIMessage.create({
        data: {
            conversationId,
            role: 'ASSISTANT',
            content,
            modelId: ctx.modelId,
            providerId: ctx.providerId,
            tokens: usage?.totalTokens ?? 0,
            cost: costUsd,
            index: (await prisma_1.prisma.aIMessage.count({ where: { conversationId } })) + 1
        }
    });
    await prisma_1.prisma.aIUsage.create({
        data: {
            userId: ctx.userId,
            conversationId,
            providerId: ctx.providerId,
            modelId: ctx.modelId,
            promptTokens: usage?.promptTokens ?? 0,
            completionTokens: usage?.completionTokens ?? 0,
            totalTokens: usage?.totalTokens ?? 0,
            cost: costUsd
        }
    });
    return assistantMessage;
};
exports.persistAssistantMessage = persistAssistantMessage;
const listMessagesForUser = async (userId, conversationId) => {
    const conversation = await prisma_1.prisma.aIConversation.findFirst({
        where: { id: conversationId, userId, deletedAt: null }
    });
    if (!conversation) {
        throw errors_1.errors.notFound('Conversation not found');
    }
    const messages = await prisma_1.prisma.aIMessage.findMany({
        where: { conversationId },
        orderBy: { index: 'asc' }
    });
    return { conversation, messages };
};
exports.listMessagesForUser = listMessagesForUser;
//# sourceMappingURL=messages.service.js.map