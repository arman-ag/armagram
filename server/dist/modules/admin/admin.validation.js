"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateUserLimitsSchema = exports.updateModelSchema = exports.createModelSchema = exports.updateProviderSchema = exports.createProviderSchema = exports.providerTypeSchema = void 0;
const zod_1 = require("zod");
exports.providerTypeSchema = zod_1.z.enum(['OPENAI', 'GEMINI', 'OPENAI_COMPATIBLE']);
exports.createProviderSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(80),
    type: exports.providerTypeSchema,
    baseUrl: zod_1.z.string().url().optional(),
    apiKey: zod_1.z.string().min(1, 'API key is required'),
    enabled: zod_1.z.boolean().optional()
});
exports.updateProviderSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(80).optional(),
    type: exports.providerTypeSchema.optional(),
    baseUrl: zod_1.z.string().url().optional(),
    apiKey: zod_1.z.string().min(1).optional(),
    enabled: zod_1.z.boolean().optional()
});
exports.createModelSchema = zod_1.z.object({
    providerId: zod_1.z.string().uuid(),
    modelId: zod_1.z.string().min(1).max(100),
    displayName: zod_1.z.string().min(1).max(120),
    description: zod_1.z.string().max(1000).optional(),
    contextWindow: zod_1.z.number().int().positive().optional(),
    maxOutputTokens: zod_1.z.number().int().positive().optional(),
    inputPricePer1M: zod_1.z.number().nonnegative().optional(),
    outputPricePer1M: zod_1.z.number().nonnegative().optional(),
    enabled: zod_1.z.boolean().optional(),
    streaming: zod_1.z.boolean().optional(),
    visibility: zod_1.z.enum(['PUBLIC', 'PRIVATE']).optional(),
    capabilities: zod_1.z.array(zod_1.z.string()).optional()
});
exports.updateModelSchema = zod_1.z.object({
    displayName: zod_1.z.string().min(1).max(120).optional(),
    description: zod_1.z.string().max(1000).optional(),
    contextWindow: zod_1.z.number().int().positive().optional(),
    maxOutputTokens: zod_1.z.number().int().positive().optional(),
    inputPricePer1M: zod_1.z.number().nonnegative().optional(),
    outputPricePer1M: zod_1.z.number().nonnegative().optional(),
    enabled: zod_1.z.boolean().optional(),
    streaming: zod_1.z.boolean().optional(),
    visibility: zod_1.z.enum(['PUBLIC', 'PRIVATE']).optional(),
    capabilities: zod_1.z.array(zod_1.z.string()).optional()
});
exports.updateUserLimitsSchema = zod_1.z.object({
    dailyTokenLimit: zod_1.z.number().int().positive().optional(),
    monthlyTokenLimit: zod_1.z.number().int().positive().optional(),
    maxMessageLength: zod_1.z.number().int().positive().optional(),
    maxHistorySize: zod_1.z.number().int().positive().optional(),
    maxOutputTokens: zod_1.z.number().int().positive().optional(),
    concurrentRequests: zod_1.z.number().int().positive().optional()
});
//# sourceMappingURL=admin.validation.js.map