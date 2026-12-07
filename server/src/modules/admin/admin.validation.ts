import { z } from 'zod';

export const providerTypeSchema = z.enum(['OPENAI', 'GEMINI', 'OPENAI_COMPATIBLE']);

export const createProviderSchema = z.object({
  name: z.string().min(1).max(80),
  type: providerTypeSchema,
  baseUrl: z.string().url().optional(),
  apiKey: z.string().min(1, 'API key is required'),
  enabled: z.boolean().optional()
});

export const updateProviderSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  type: providerTypeSchema.optional(),
  baseUrl: z.string().url().optional(),
  apiKey: z.string().min(1).optional(),
  enabled: z.boolean().optional()
});

export const createModelSchema = z.object({
  providerId: z.string().uuid(),
  modelId: z.string().min(1).max(100),
  displayName: z.string().min(1).max(120),
  description: z.string().max(1000).optional(),
  contextWindow: z.number().int().positive().optional(),
  maxOutputTokens: z.number().int().positive().optional(),
  inputPricePer1M: z.number().nonnegative().optional(),
  outputPricePer1M: z.number().nonnegative().optional(),
  enabled: z.boolean().optional(),
  streaming: z.boolean().optional(),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).optional(),
  capabilities: z.array(z.string()).optional()
});

export const updateModelSchema = z.object({
  displayName: z.string().min(1).max(120).optional(),
  description: z.string().max(1000).optional(),
  contextWindow: z.number().int().positive().optional(),
  maxOutputTokens: z.number().int().positive().optional(),
  inputPricePer1M: z.number().nonnegative().optional(),
  outputPricePer1M: z.number().nonnegative().optional(),
  enabled: z.boolean().optional(),
  streaming: z.boolean().optional(),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).optional(),
  capabilities: z.array(z.string()).optional()
});

export const updateUserLimitsSchema = z.object({
  dailyTokenLimit: z.number().int().positive().optional(),
  monthlyTokenLimit: z.number().int().positive().optional(),
  maxMessageLength: z.number().int().positive().optional(),
  maxHistorySize: z.number().int().positive().optional(),
  maxOutputTokens: z.number().int().positive().optional(),
  concurrentRequests: z.number().int().positive().optional()
});
