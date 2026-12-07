"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordUsage = exports.checkUserQuota = exports.getTokenUsageSince = void 0;
const prisma_1 = require("../../config/prisma");
const errors_1 = require("../../common/errors");
const getTokenUsageSince = async (userId, since) => {
    const aggregate = await prisma_1.prisma.aIUsage.aggregate({
        where: { userId, createdAt: { gte: since } },
        _sum: { totalTokens: true, promptTokens: true, completionTokens: true, cost: true }
    });
    return {
        promptTokens: Number(aggregate._sum.promptTokens ?? 0),
        completionTokens: Number(aggregate._sum.completionTokens ?? 0),
        totalTokens: Number(aggregate._sum.totalTokens ?? 0),
        cost: Number(aggregate._sum.cost ?? 0)
    };
};
exports.getTokenUsageSince = getTokenUsageSince;
const checkUserQuota = async (userId, limits) => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const [daily, monthly] = await Promise.all([
        (0, exports.getTokenUsageSince)(userId, startOfDay),
        (0, exports.getTokenUsageSince)(userId, startOfMonth)
    ]);
    if (daily.totalTokens >= limits.dailyTokenLimit) {
        throw errors_1.errors.quotaExceeded('Daily token quota exceeded');
    }
    if (monthly.totalTokens >= limits.monthlyTokenLimit) {
        throw errors_1.errors.quotaExceeded('Monthly token quota exceeded');
    }
    return { daily, monthly };
};
exports.checkUserQuota = checkUserQuota;
const recordUsage = async (data) => {
    await prisma_1.prisma.aIUsage.create({
        data: {
            userId: data.userId,
            conversationId: data.conversationId ?? undefined,
            providerId: data.providerId ?? undefined,
            modelId: data.modelId ?? undefined,
            promptTokens: data.promptTokens,
            completionTokens: data.completionTokens,
            totalTokens: data.totalTokens,
            cost: data.cost
        }
    });
};
exports.recordUsage = recordUsage;
//# sourceMappingURL=usage.service.js.map