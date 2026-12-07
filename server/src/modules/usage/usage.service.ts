import { prisma } from '../../config/prisma';
import { errors } from '../../common/errors';

export interface TokenUsageSummary {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cost: number;
}

export const getTokenUsageSince = async (userId: string, since: Date): Promise<TokenUsageSummary> => {
  const aggregate = await prisma.aIUsage.aggregate({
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

export const checkUserQuota = async (userId: string, limits: { dailyTokenLimit: number; monthlyTokenLimit: number }) => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [daily, monthly] = await Promise.all([
    getTokenUsageSince(userId, startOfDay),
    getTokenUsageSince(userId, startOfMonth)
  ]);

  if (daily.totalTokens >= limits.dailyTokenLimit) {
    throw errors.quotaExceeded('Daily token quota exceeded');
  }
  if (monthly.totalTokens >= limits.monthlyTokenLimit) {
    throw errors.quotaExceeded('Monthly token quota exceeded');
  }

  return { daily, monthly };
};

export const recordUsage = async (data: {
  userId: string;
  conversationId?: string;
  providerId?: string;
  modelId?: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cost: number;
}): Promise<void> => {
  await prisma.aIUsage.create({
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
