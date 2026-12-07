import { prisma } from '../../config/prisma';
import { DEFAULT_MAX_HISTORY_SIZE, DEFAULT_MAX_OUTPUT_TOKENS, DEFAULT_DAILY_TOKEN_LIMIT, DEFAULT_MONTHLY_TOKEN_LIMIT, DEFAULT_MAX_MESSAGE_LENGTH, DEFAULT_CONCURRENT_REQUESTS } from '../../config';
import { errors } from '../../common/errors';
import { decryptSecret } from '../../common/utils/crypto';
import { AuthUser, Role } from '../../common/types';
import { AiProviderType, AIStreamEvent, ProviderMessage, ProviderPricing, TokenUsage } from './providers';
import { defaultProviderRegistry } from './registry';
import { persistAssistantMessage, persistUserMessage } from '../messages/messages.service';
import { checkUserQuota } from '../usage/usage.service';

export interface PreparedChatContext {
  userId: string;
  userMessageId: string;
  conversationId: string;
  providerId: string;
  providerType: AiProviderType;
  providerApiKey: string;
  providerBaseUrl?: string;
  providerTimeoutMs?: number;
  modelId: string;
  pricing: ProviderPricing;
  messages: ProviderMessage[];
  maxTokens: number;
}

export interface ChatExecutionResult {
  conversationId: string;
  assistantMessageId?: string;
  content: string;
  usage?: TokenUsage;
  costUsd: number;
  modelId: string;
  providerId?: string;
}

const getUserLimits = async (userId: string) => {
  const limits = await prisma.aIUserLimit.findUnique({ where: { userId } });
  if (limits) {
    return limits;
  }
  return prisma.aIUserLimit.create({
    data: {
      userId,
      dailyTokenLimit: DEFAULT_DAILY_TOKEN_LIMIT,
      monthlyTokenLimit: DEFAULT_MONTHLY_TOKEN_LIMIT,
      maxMessageLength: DEFAULT_MAX_MESSAGE_LENGTH,
      maxHistorySize: DEFAULT_MAX_HISTORY_SIZE,
      maxOutputTokens: DEFAULT_MAX_OUTPUT_TOKENS,
      concurrentRequests: DEFAULT_CONCURRENT_REQUESTS
    }
  });
};

const resolveChatModel = async (
  userId: string,
  userRole: Role,
  modelId?: string
): Promise<{
  providerId: string;
  providerType: AiProviderType;
  providerApiKey: string;
  providerBaseUrl?: string;
  providerTimeoutMs?: number;
  modelId: string;
  pricing: ProviderPricing;
}> => {
  const modelRecord = modelId
    ? await prisma.aIModel.findUnique({ where: { id: modelId }, include: { provider: true } })
    : await prisma.aIModel.findFirst({
        where: { enabled: true, visibility: 'PUBLIC', provider: { enabled: true } },
        orderBy: { createdAt: 'asc' },
        take: 1,
        include: { provider: true }
      });

  if (!modelRecord) {
    throw errors.badRequest('Requested model is not available');
  }

  const provider = modelRecord.provider;
  if (!provider || !provider.enabled) {
    throw errors.badRequest('Requested model provider is not available');
  }

  const isAdmin = userRole === 'ADMIN';
  const allowed = modelRecord.visibility === 'PUBLIC' || isAdmin;
  if (!allowed) {
    throw errors.forbidden('Model is not accessible for the current user');
  }

  const pricing = {
    inputPer1M: Number(modelRecord.inputPricePer1M ?? 0),
    outputPer1M: Number(modelRecord.outputPricePer1M ?? 0)
  };

  const providerApiKey = decryptSecret(provider.apiKeyEnc);

  return {
    providerId: provider.id,
    providerType: provider.type as AiProviderType,
    providerApiKey,
    providerBaseUrl: provider.baseUrl ?? undefined,
    providerTimeoutMs: undefined,
    modelId: modelRecord.modelId,
    pricing
  };
};

const checkQuota = async (userId: string, limits: { dailyTokenLimit: number; monthlyTokenLimit: number }) => {
  await checkUserQuota(userId, limits);
};

const estimateCost = (usage: TokenUsage | undefined, pricing: ProviderPricing): number => {
  if (!usage) {
    return 0;
  }
  const inputCost = (usage.promptTokens * (pricing.inputPer1M ?? 0)) / 1_000_000;
  const outputCost = (usage.completionTokens * (pricing.outputPer1M ?? 0)) / 1_000_000;
  return inputCost + outputCost;
};

const buildProviderMessages = (history: { role: string; content: string }[], newMessage: string, maxHistorySize: number): ProviderMessage[] => {
  const mapped = history
    .map((m) => ({
      role: (m.role === 'ASSISTANT' ? 'assistant' : 'user') as 'user' | 'assistant',
      content: m.content
    }))
    .slice(-Math.max(2, maxHistorySize));
  const messages: ProviderMessage[] = [...mapped, { role: 'user', content: newMessage }];
  return messages.slice(-Math.max(2, maxHistorySize));
};

const providerRequestCounts = new Map<string, number>();

const acquireProviderRequest = (userId: string, limit: number): void => {
  const current = providerRequestCounts.get(userId) ?? 0;
  if (current >= limit) {
    throw errors.quotaExceeded('Concurrent request limit reached');
  }
  providerRequestCounts.set(userId, current + 1);
};

const releaseProviderRequest = (userId: string): void => {
  const current = providerRequestCounts.get(userId) ?? 0;
  if (current <= 1) {
    providerRequestCounts.delete(userId);
    return;
  }
  providerRequestCounts.set(userId, current - 1);
};

export const prepareChat = async (input: {
  userId: string;
  conversationId?: string;
  message: string;
  modelId?: string;
  userRole: Role;
}): Promise<PreparedChatContext> => {
  const limits = await getUserLimits(input.userId);
  if (input.message.length > limits.maxMessageLength) {
    throw errors.badRequest('Message exceeds maximum allowed length');
  }

  const resolved = await resolveChatModel(input.userId, input.userRole, input.modelId);
  await checkQuota(input.userId, { dailyTokenLimit: limits.dailyTokenLimit, monthlyTokenLimit: limits.monthlyTokenLimit });

  acquireProviderRequest(input.userId, limits.concurrentRequests);

  let conversationId: string;
  let userMessageId: string;
  if (input.conversationId) {
    const existing = await prisma.aIConversation.findFirst({
      where: { id: input.conversationId, userId: input.userId, deletedAt: null }
    });
    if (!existing) {
      releaseProviderRequest(input.userId);
      throw errors.notFound('Conversation not found');
    }
    conversationId = existing.id;
    const userMessage = await persistUserMessage(conversationId, input.message, resolved);
    userMessageId = userMessage.id;
  } else {
    const created = await prisma.aIConversation.create({ data: { userId: input.userId, title: input.message.slice(0, 60) } });
    conversationId = created.id;
    const userMessage = await persistUserMessage(conversationId, input.message, resolved);
    userMessageId = userMessage.id;
  }

  const history = await prisma.aIMessage.findMany({
    where: { conversationId, role: { in: ['USER', 'ASSISTANT'] } },
    orderBy: { index: 'asc' }
  });

  const messages = buildProviderMessages(history, input.message, limits.maxHistorySize);

  const maxTokens = typeof limits.maxOutputTokens === 'number' ? limits.maxOutputTokens : DEFAULT_MAX_OUTPUT_TOKENS;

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

export const executeAssistant = async (ctx: PreparedChatContext): Promise<ChatExecutionResult> => {
  try {
    const provider = defaultProviderRegistry.resolve({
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
    const assistantMessage = await persistAssistantMessage(ctx.conversationId, ctx, content, result.usage);
    return {
      conversationId: ctx.conversationId,
      assistantMessageId: assistantMessage.id,
      content,
      usage: result.usage,
      costUsd: estimateCost(result.usage, ctx.pricing),
      modelId: ctx.modelId,
      providerId: ctx.providerId
    };
  } finally {
    releaseProviderRequest(ctx.userId);
  }
};

const executeAssistantStreamInner = async function* (ctx: PreparedChatContext): AsyncGenerator<AIStreamEvent> {
  const provider = defaultProviderRegistry.resolve({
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
  let usage: TokenUsage | undefined;
  let finishReason: string | undefined;
  let messageId = '';
  let error: AIStreamEvent | undefined;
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
  const assistantMessage = await persistAssistantMessage(ctx.conversationId, ctx, content, usage);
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

export async function* executeAssistantStream(ctx: PreparedChatContext): AsyncGenerator<AIStreamEvent> {
  try {
    yield* executeAssistantStreamInner(ctx);
  } finally {
    releaseProviderRequest(ctx.userId);
  }
}
