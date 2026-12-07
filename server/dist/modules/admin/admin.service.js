"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateUserLimits = exports.listUsage = exports.listUsers = exports.updateModel = exports.createModel = exports.listModels = exports.testProviderConnection = exports.updateProvider = exports.createProvider = exports.listProviders = exports.createAuditLog = void 0;
const prisma_1 = require("../../config/prisma");
const errors_1 = require("../../common/errors");
const crypto_1 = require("../../common/utils/crypto");
const providers_1 = require("../ai/providers");
const createAuditLog = async (adminId, action, entity, entityId, details) => {
    await prisma_1.prisma.adminAuditLog.create({
        data: {
            adminId,
            action,
            entity,
            entityId,
            details: (details ?? undefined),
            ip: undefined
        }
    });
};
exports.createAuditLog = createAuditLog;
const listProviders = async () => {
    const providers = await prisma_1.prisma.aIProvider.findMany({ orderBy: { createdAt: 'asc' } });
    return providers.map((provider) => {
        const { apiKeyEnc: _apiKey, ...safe } = provider;
        return safe;
    });
};
exports.listProviders = listProviders;
const createProvider = async (input) => {
    const provider = await prisma_1.prisma.aIProvider.create({
        data: {
            name: input.name,
            type: input.type,
            baseUrl: input.baseUrl,
            apiKeyEnc: (0, crypto_1.encryptSecret)(input.apiKey),
            enabled: input.enabled ?? true
        }
    });
    return provider;
};
exports.createProvider = createProvider;
const updateProvider = async (id, input) => {
    const provider = await prisma_1.prisma.aIProvider.findUnique({ where: { id } });
    if (!provider) {
        throw errors_1.errors.notFound('Provider not found');
    }
    const updated = await prisma_1.prisma.aIProvider.update({
        where: { id },
        data: {
            name: input.name ?? provider.name,
            type: input.type ?? provider.type,
            baseUrl: input.baseUrl ?? provider.baseUrl,
            enabled: input.enabled ?? provider.enabled,
            ...(input.apiKey ? { apiKeyEnc: (0, crypto_1.encryptSecret)(input.apiKey) } : {})
        }
    });
    return updated;
};
exports.updateProvider = updateProvider;
const testProviderConnection = async (providerId) => {
    const provider = await prisma_1.prisma.aIProvider.findUnique({ where: { id: providerId } });
    if (!provider) {
        throw errors_1.errors.notFound('Provider not found');
    }
    const model = await prisma_1.prisma.aIModel.findFirst({ where: { providerId } });
    const adapter = providers_1.defaultProviderRegistry.resolve({
        providerId,
        type: provider.type,
        apiKey: provider.apiKeyEnc,
        baseUrl: provider.baseUrl ?? undefined,
        modelId: model?.modelId ?? 'default-model'
    });
    const result = await adapter.testConnection({
        providerId,
        modelId: model?.modelId ?? 'default-model',
        messages: [{ role: 'user', content: 'ping' }],
        maxTokens: 1
    });
    return result;
};
exports.testProviderConnection = testProviderConnection;
const listModels = async () => {
    const models = await prisma_1.prisma.aIModel.findMany({ include: { provider: true }, orderBy: { createdAt: 'asc' } });
    return models;
};
exports.listModels = listModels;
const createModel = async (input) => {
    const model = await prisma_1.prisma.aIModel.create({
        data: {
            providerId: input.providerId,
            modelId: input.modelId,
            displayName: input.displayName,
            description: input.description,
            contextWindow: input.contextWindow,
            maxOutputTokens: input.maxOutputTokens,
            inputPricePer1M: input.inputPricePer1M ?? 0,
            outputPricePer1M: input.outputPricePer1M ?? 0,
            enabled: input.enabled ?? true,
            streaming: input.streaming ?? true,
            visibility: input.visibility ?? 'PUBLIC',
            capabilities: input.capabilities ?? ['chat']
        }
    });
    return model;
};
exports.createModel = createModel;
const updateModel = async (id, input) => {
    const model = await prisma_1.prisma.aIModel.findUnique({ where: { id } });
    if (!model) {
        throw errors_1.errors.notFound('Model not found');
    }
    const updated = await prisma_1.prisma.aIModel.update({
        where: { id },
        data: {
            displayName: input.displayName ?? model.displayName,
            description: input.description ?? model.description,
            contextWindow: input.contextWindow ?? model.contextWindow,
            maxOutputTokens: input.maxOutputTokens ?? model.maxOutputTokens,
            inputPricePer1M: input.inputPricePer1M ?? model.inputPricePer1M,
            outputPricePer1M: input.outputPricePer1M ?? model.outputPricePer1M,
            enabled: input.enabled ?? model.enabled,
            streaming: input.streaming ?? model.streaming,
            visibility: input.visibility ?? model.visibility,
            capabilities: input.capabilities ?? model.capabilities
        }
    });
    return updated;
};
exports.updateModel = updateModel;
const listUsers = async () => {
    const users = await prisma_1.prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
    return users.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
    }));
};
exports.listUsers = listUsers;
const listUsage = async () => {
    const usage = await prisma_1.prisma.aIUsage.groupBy({
        by: ['userId'],
        _sum: { totalTokens: true, promptTokens: true, completionTokens: true, cost: true },
        _count: { _all: true }
    });
    const userIds = usage.map((entry) => entry.userId);
    const users = await prisma_1.prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, email: true } });
    const userEmailMap = new Map(users.map((user) => [user.id, user.email]));
    return usage.map((entry) => ({
        userId: entry.userId,
        email: userEmailMap.get(entry.userId) ?? 'unknown',
        promptTokens: Number(entry._sum.promptTokens ?? 0),
        completionTokens: Number(entry._sum.completionTokens ?? 0),
        totalTokens: Number(entry._sum.totalTokens ?? 0),
        cost: Number(entry._sum.cost ?? 0),
        requests: entry._count._all
    }));
};
exports.listUsage = listUsage;
const updateUserLimits = async (userId, input) => {
    const limits = await prisma_1.prisma.aIUserLimit.upsert({
        where: { userId },
        create: {
            userId,
            dailyTokenLimit: input.dailyTokenLimit ?? 50_000,
            monthlyTokenLimit: input.monthlyTokenLimit ?? 1_500_000,
            maxMessageLength: input.maxMessageLength ?? 4_000,
            maxHistorySize: input.maxHistorySize ?? 20,
            maxOutputTokens: input.maxOutputTokens ?? 4_096,
            concurrentRequests: input.concurrentRequests ?? 3
        },
        update: {
            dailyTokenLimit: input.dailyTokenLimit ?? undefined,
            monthlyTokenLimit: input.monthlyTokenLimit ?? undefined,
            maxMessageLength: input.maxMessageLength ?? undefined,
            maxHistorySize: input.maxHistorySize ?? undefined,
            maxOutputTokens: input.maxOutputTokens ?? undefined,
            concurrentRequests: input.concurrentRequests ?? undefined
        }
    });
    return limits;
};
exports.updateUserLimits = updateUserLimits;
//# sourceMappingURL=admin.service.js.map