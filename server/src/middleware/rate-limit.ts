import { rateLimit } from 'express-rate-limit';
import { env } from '../config';
import { errors } from '../common/errors';

const rateLimitResponse = (req: any, res: any, _next: any, options: any) => {
  res.status(options.statusCode).json({
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please try again later'
    }
  });
};

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.RATE_LIMIT_GLOBAL,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitResponse
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.RATE_LIMIT_AUTH,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitResponse
});

export const aiChatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.RATE_LIMIT_AI,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitResponse
});
