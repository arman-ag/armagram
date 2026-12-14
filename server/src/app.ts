import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { json, urlencoded } from 'express';
import { env } from './config';
import { errorHandler } from './middleware/error-handler';
import { globalLimiter, authLimiter, aiChatLimiter } from './middleware/rate-limit';
import { authenticate } from './middleware/authenticate';
import { authorize } from './middleware/authorize';
import { getHealth } from './modules/health/health.controller';
import authRoutes from './modules/auth/auth.routes';
import aiRoutes from './modules/ai/ai.routes';
import conversationsRoutes from './modules/conversations/conversations.routes';
import usersRoutes from './modules/users/users.routes';
import usageRoutes from './modules/usage/usage.routes';
import adminRoutes from './modules/admin/admin.routes';

export const createApp = (): Express => {
  const app = express();

  const allowedOrigins = env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean);
  const isLocalDevOrigin = (origin: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        const isAllowed =
          !origin ||
          allowedOrigins.includes(origin) ||
          // In development the React dev server can fall back to another port
          // (for example 3000 -> 3002 when the default port is busy).
          (env.NODE_ENV !== 'production' && isLocalDevOrigin(origin));
        return callback(null, isAllowed);
      },
      credentials: true
    })
  );
  app.use(json({ limit: '1mb' }));
  app.use(urlencoded({ extended: false, limit: '1mb' }));

  app.use('/api', globalLimiter);

  app.get('/api/v1/health', getHealth);
  app.use('/api/v1/auth', authLimiter, authRoutes);
  app.use('/api/v1/ai', aiChatLimiter, aiRoutes);
  app.use('/api/v1/conversations', conversationsRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/usage', usageRoutes);
  app.use('/api/v1/admin', authenticate, authorize('ADMIN'), adminRoutes);

  app.use(errorHandler);

  return app;
};
