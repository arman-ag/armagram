import { prisma } from '../../config/prisma';
import { errors } from '../../common/errors';
import { PreparedChatContext } from '../ai/chat.service';
import { ProviderPricing, TokenUsage } from '../ai/providers';

const estimateCost = (usage: TokenUsage | undefined, pricing: ProviderPricing): number => {
  if (!usage) {
    return 0;
  }
  const inputCost = (usage.promptTokens * (pricing.inputPer1M ?? 0)) / 1_000_000;
  const outputCost = (usage.completionTokens * (pricing.outputPer1M ?? 0)) / 1_000_000;
  return inputCost + outputCost;
};

export const persistUserMessage = async (
  conversationId: string,
  content: string,
  resolved: { providerId: string; modelId: string }
) => {
  const userMessage = await prisma.aIMessage.create({
    data: {
      conversationId,
      role: 'USER',
      content,
      modelId: resolved.modelId,
      providerId: resolved.providerId,
      tokens: 0,
      cost: 0,
      index: (await prisma.aIMessage.count({ where: { conversationId } })) + 1
    }
  });
  return userMessage;
};

export const persistAssistantMessage = async (
  conversationId: string,
  ctx: PreparedChatContext,
  content: string,
  usage?: TokenUsage
) => {
  const costUsd = estimateCost(usage, ctx.pricing);
  const assistantMessage = await prisma.aIMessage.create({
    data: {
      conversationId,
      role: 'ASSISTANT',
      content,
      modelId: ctx.modelId,
      providerId: ctx.providerId,
      tokens: usage?.totalTokens ?? 0,
      cost: costUsd,
      index: (await prisma.aIMessage.count({ where: { conversationId } })) + 1
    }
  });
  await prisma.aIUsage.create({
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

export const listMessagesForUser = async (userId: string, conversationId: string) => {
  const conversation = await prisma.aIConversation.findFirst({
    where: { id: conversationId, userId, deletedAt: null }
  });
  if (!conversation) {
    throw errors.notFound('Conversation not found');
  }
  const messages = await prisma.aIMessage.findMany({
    where: { conversationId },
    orderBy: { index: 'asc' }
  });
  return { conversation, messages };
};
