"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_CONCURRENT_REQUESTS = exports.DEFAULT_MAX_OUTPUT_TOKENS = exports.DEFAULT_MAX_HISTORY_SIZE = exports.DEFAULT_MAX_MESSAGE_LENGTH = exports.DEFAULT_MONTHLY_TOKEN_LIMIT = exports.DEFAULT_DAILY_TOKEN_LIMIT = exports.JWT_REFRESH_TTL_SECONDS = exports.JWT_ACCESS_TTL_SECONDS = exports.env = void 0;
const zod_1 = require("zod");
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(['development', 'test', 'production']).default('development'),
    PORT: zod_1.z.coerce.number().int().positive().default(3001),
    HOST: zod_1.z.string().default('0.0.0.0'),
    DATABASE_URL: zod_1.z.string().min(1, 'DATABASE_URL is required'),
    JWT_ACCESS_SECRET: zod_1.z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters long'),
    JWT_REFRESH_SECRET: zod_1.z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters long'),
    JWT_ACCESS_EXPIRES_MINUTES: zod_1.z.coerce.number().int().positive().default(15),
    JWT_REFRESH_EXPIRES_DAYS: zod_1.z.coerce.number().int().positive().default(30),
    ENCRYPTION_KEY: zod_1.z
        .string()
        .regex(/^[a-fA-F0-9]{64}$/, 'ENCRYPTION_KEY must be a 64 character hex string (32 bytes)'),
    OPENAI_API_KEY: zod_1.z.string().optional(),
    OPENAI_BASE_URL: zod_1.z.string().optional(),
    OPENAI_MODEL: zod_1.z.string().optional(),
    GEMINI_API_KEY: zod_1.z.string().optional(),
    GEMINI_MODEL: zod_1.z.string().default('gemini-2.0-flash'),
    CORS_ORIGIN: zod_1.z.string().default('http://localhost:3000'),
    LOG_LEVEL: zod_1.z.string().default('info'),
    RATE_LIMIT_GLOBAL: zod_1.z.coerce.number().int().positive().default(300),
    RATE_LIMIT_AUTH: zod_1.z.coerce.number().int().positive().default(20),
    RATE_LIMIT_AI: zod_1.z.coerce.number().int().positive().default(10)
});
exports.env = envSchema.parse(process.env);
exports.JWT_ACCESS_TTL_SECONDS = exports.env.JWT_ACCESS_EXPIRES_MINUTES * 60;
exports.JWT_REFRESH_TTL_SECONDS = exports.env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60;
exports.DEFAULT_DAILY_TOKEN_LIMIT = 50_000;
exports.DEFAULT_MONTHLY_TOKEN_LIMIT = 1_500_000;
exports.DEFAULT_MAX_MESSAGE_LENGTH = 4_000;
exports.DEFAULT_MAX_HISTORY_SIZE = 20;
exports.DEFAULT_MAX_OUTPUT_TOKENS = 4_096;
exports.DEFAULT_CONCURRENT_REQUESTS = 3;
//# sourceMappingURL=index.js.map