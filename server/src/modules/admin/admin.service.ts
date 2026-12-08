import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { errors } from '../../common/errors';
import { encryptSecret, decryptSecret } from '../../common/utils/crypto';
import { AiProviderType } from '../ai/providers';
import { defaultProviderRegistry } from '../ai/providers';

export const createAuditLog = async (adminId: string, action: string, entity: string, entityId: string, details?: Record<string, unknown>) => {
  await prisma.adminAuditLog.create({
    data: {
      adminId,
      action,
      entity,
      entityId,
      details: (details ?? undefined) as Prisma.InputJsonValue | undefined,
      ip: undefined
    }
  });
};

export const listProviders = async () => {
  const providers = await prisma.aIProvider.findMany({ orderBy: { createdAt: 'asc' } });
  return providers.map((provider) => {
    const { apiKeyEnc: _apiKey, ...safe } = provider;
    return safe;
  });
};

export const createProvider = async (input: {
  name: string;
  type: AiProviderType;
  baseUrl?: string;
  apiKey: string;
  enabled?: boolean;
}) => {
  const provider = await prisma.aIProvider.create({
    data: {
      name: input.name,
      type: input.type,
      baseUrl: input.baseUrl,
      apiKeyEnc: encryptSecret(input.apiKey),
      enabled: input.enabled ?? true
    }
  });
  return provider;
};

export const updateProvider = async (id: string, input: {
  name?: string;
  type?: AiProviderType;
  baseUrl?: string;
  apiKey?: string;
  enabled?: boolean;
}) => {
  const provider = await prisma.aIProvider.findUnique({ where: { id } });
  if (!provider) {
    throw errors.notFound('Provider not found');
  }
  const updated = await prisma.aIProvider.update({
    where: { id },
    data: {
      name: input.name ?? provider.name,
      type: input.type ?? provider.type,
      baseUrl: input.baseUrl ?? provider.baseUrl,
      enabled: input.enabled ?? provider.enabled,
      ...(input.apiKey ? { apiKeyEnc: encryptSecret(input.apiKey) } : {})
    }
  });
  return updated;
};

export const testProviderConnection = async (providerId: string) => {
  const provider = await prisma.aIProvider.findUnique({ where: { id: providerId } });
  if (!provider) {
    throw errors.notFound('Provider not found');
  }
  const model = await prisma.aIModel.findFirst({ where: { providerId } });
  const adapter = defaultProviderRegistry.resolve({
    providerId,
    type: provider.type as AiProviderType,
    apiKey: decryptSecret(provider.apiKeyEnc),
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

export const listModels = async () => {
  const models = await prisma.aIModel.findMany({ include: { provider: true }, orderBy: { createdAt: 'asc' } });
  return models;
};

export const createModel = async (input: {
  providerId: string;
  modelId: string;
  displayName: string;
  description?: string;
  contextWindow?: number;
  maxOutputTokens?: number;
  inputPricePer1M?: number;
  outputPricePer1M?: number;
  enabled?: boolean;
  streaming?: boolean;
  visibility?: 'PUBLIC' | 'PRIVATE';
  capabilities?: string[];
}) => {
  const model = await prisma.aIModel.create({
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

export const updateModel = async (id: string, input: {
  displayName?: string;
  description?: string;
  contextWindow?: number;
  maxOutputTokens?: number;
  inputPricePer1M?: number;
  outputPricePer1M?: number;
  enabled?: boolean;
  streaming?: boolean;
  visibility?: 'PUBLIC' | 'PRIVATE';
  capabilities?: string[];
}) => {
  const model = await prisma.aIModel.findUnique({ where: { id } });
  if (!model) {
    throw errors.notFound('Model not found');
  }
  const updated = await prisma.aIModel.update({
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

export const listUsers = async () => {
  const users = await prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
  return users.map((user) => ({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  }));
};

export const listUsage = async () => {
  const usage = await prisma.aIUsage.groupBy({
    by: ['userId'],
    _sum: { totalTokens: true, promptTokens: true, completionTokens: true, cost: true },
    _count: { _all: true }
  });
  const userIds = usage.map((entry) => entry.userId);
  const users = await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, email: true } });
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

export const updateUserLimits = async (userId: string, input: {
  dailyTokenLimit?: number;
  monthlyTokenLimit?: number;
  maxMessageLength?: number;
  maxHistorySize?: number;
  maxOutputTokens?: number;
  concurrentRequests?: number;
}) => {
  const limits = await prisma.aIUserLimit.upsert({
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
