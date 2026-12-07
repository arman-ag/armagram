import pino from 'pino';
import { AsyncLocalStorage } from 'node:async_hooks';
import { env } from '../../config';

export interface RequestContext {
  requestId: string;
}

const asyncLocalStorage = new AsyncLocalStorage<RequestContext>();

export const logger = pino({
  level: env.LOG_LEVEL,
  base: { service: 'armagaram-server' },
  timestamp: pino.stdTimeFunctions.isoTime
});

export const generateRequestId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const runWithRequestContext = async <T>(
  requestId: string,
  fn: () => Promise<T> | T
): Promise<T> => asyncLocalStorage.run({ requestId }, fn);

export const getRequestContext = (): RequestContext | undefined => asyncLocalStorage.getStore();

export const getLogger = (scope: string) => logger.child({ scope });

export const logInfo = (scope: string, message: string, context?: Record<string, unknown>) =>
  logger.info({ scope, ...context }, message);

export const logError = (scope: string, message: string, error: unknown, context?: Record<string, unknown>) => {
  logger.error(
    { scope, err: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : error, ...context },
    message
  );
};
