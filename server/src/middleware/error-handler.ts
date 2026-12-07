import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { ApiError, ErrorCode, isApiError, ApiErrorBody } from '../common/errors';
import { getLogger } from '../common/logger';
import { getRequestContext } from '../common/logger';

const statusCodeFor = (error: unknown): number => {
  if (error instanceof ApiError) {
    return error.statusCode;
  }
  if (error instanceof ZodError) {
    return 400;
  }
  const candidate = error as { status?: number; statusCode?: number; type?: string } | null;
  if (typeof candidate?.status === 'number') {
    return candidate.status;
  }
  if (typeof candidate?.statusCode === 'number') {
    return candidate.statusCode;
  }
  if (candidate?.type === 'entity.too.large') {
    return 413;
  }
  if (candidate?.type === 'entity.parse.failed') {
    return 400;
  }
  return 500;
};

export const errorHandler = (
  error: unknown,
  req: Request,
  res: Response,
  next: (err?: unknown) => void
) => {
  const requestContext = getRequestContext();
  const requestId = requestContext?.requestId ?? 'unknown';
  const log = getLogger('http-error');

  let statusCode = statusCodeFor(error);
  let code: string = 'INTERNAL';
  let message = 'Internal server error';
  let details: unknown;

  if (error instanceof ApiError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
    details = error.details;
  } else if (error instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = error.flatten().fieldErrors;
  } else if (error && typeof error === 'object') {
    const maybeError = error as { code?: unknown; message?: unknown };
    if (typeof maybeError.code === 'string') {
      code = maybeError.code;
    }
    if (typeof maybeError.message === 'string') {
      message = maybeError.message;
    }
  }

  if (statusCode >= 500) {
    log.error({ requestId, err: error instanceof Error ? error.message : error, stack: error instanceof Error ? error.stack : undefined }, 'request failed');
  }

  if (res.headersSent) {
    return next(error);
  }

  const body: ApiErrorBody = { error: { code, message } };
  if (details !== undefined) {
    body.error.details = details;
  }

  return res.status(statusCode).json(body);
};
