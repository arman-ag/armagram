import 'dotenv/config';
import { z } from 'zod';
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  HOST: z.string().default('0.0.0.0'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters long'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters long'),
  JWT_ACCESS_EXPIRES_MINUTES: z.coerce.number().int().positive().default(15),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(30),
  ENCRYPTION_KEY: z
    .string()
    .regex(/^[a-fA-F0-9]{64}$/, 'ENCRYPTION_KEY must be a 64 character hex string (32 bytes)'),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_BASE_URL: z.string().optional(),
  OPENAI_MODEL: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-2.0-flash'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  LOG_LEVEL: z.string().default('info'),
  RATE_LIMIT_GLOBAL: z.coerce.number().int().positive().default(300),
  RATE_LIMIT_AUTH: z.coerce.number().int().positive().default(20),
  RATE_LIMIT_AI: z.coerce.number().int().positive().default(10),
  AI_PROVIDER: z.enum(['OPENAI', 'GEMINI', 'OPENAI_COMPATIBLE']).default('OPENAI_COMPATIBLE'),
  AI_MODEL: z.string().default('gpt-4o')
});

export const env = envSchema.parse(process.env);

export const JWT_ACCESS_TTL_SECONDS = env.JWT_ACCESS_EXPIRES_MINUTES * 60;
export const JWT_REFRESH_TTL_SECONDS = env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60;

export const DEFAULT_DAILY_TOKEN_LIMIT = 50_000;
export const DEFAULT_MONTHLY_TOKEN_LIMIT = 1_500_000;
export const DEFAULT_MAX_MESSAGE_LENGTH = 4_000;
export const DEFAULT_MAX_HISTORY_SIZE = 20;
export const DEFAULT_MAX_OUTPUT_TOKENS = 4_096;
export const DEFAULT_CONCURRENT_REQUESTS = 3;
