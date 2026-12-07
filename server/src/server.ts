import { Server } from 'http';
import { createApp } from './app';
import { env } from './config';
import { logger } from './common/logger';
import { prisma } from './config/prisma';

const start = async (): Promise<void> => {
  const app = createApp();
  const server: Server = app.listen(env.PORT, env.HOST, () => {
    logger.info({ port: env.PORT, host: env.HOST }, 'Armagaram API server started');
  });

  let shuttingDown = false;

  const shutdown = async (signal: string) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    logger.info({ signal }, 'Graceful shutdown initiated');
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
      setTimeout(() => resolve(), 10_000).unref();
    });
    await prisma.$disconnect();
    logger.info('Database connection released');
    process.exit(0);
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
};

start().catch((error) => {
  logger.error({ err: error instanceof Error ? error.message : error }, 'Failed to start server');
  process.exit(1);
});
