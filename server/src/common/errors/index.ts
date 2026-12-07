export enum ErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  PAYLOAD_TOO_LARGE = 'PAYLOAD_TOO_LARGE',
  ABORTED = 'ABORTED',
  PROVIDER_ERROR = 'PROVIDER_ERROR',
  PROVIDER_UNAVAILABLE = 'PROVIDER_UNAVAILABLE',
  INTERNAL = 'INTERNAL'
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details?: unknown;

  constructor(statusCode: number, code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const errors = {
  badRequest: (message = 'Invalid request', details?: unknown) =>
    new ApiError(400, ErrorCode.VALIDATION_ERROR, message, details),
  unauthorized: (message = 'Unauthorized') => new ApiError(401, ErrorCode.UNAUTHORIZED, message),
  tokenExpired: (message = 'Token expired') => new ApiError(401, ErrorCode.TOKEN_EXPIRED, message),
  forbidden: (message = 'Forbidden') => new ApiError(403, ErrorCode.FORBIDDEN, message),
  notFound: (message = 'Resource not found') => new ApiError(404, ErrorCode.NOT_FOUND, message),
  conflict: (message = 'Conflict') => new ApiError(409, ErrorCode.CONFLICT, message),
  quotaExceeded: (message = 'Quota exceeded') => new ApiError(429, ErrorCode.QUOTA_EXCEEDED, message),
  rateLimitExceeded: (message = 'Rate limit exceeded') =>
    new ApiError(429, ErrorCode.RATE_LIMIT_EXCEEDED, message),
  payloadTooLarge: (message = 'Payload too large') =>
    new ApiError(413, ErrorCode.PAYLOAD_TOO_LARGE, message),
  aborted: (message = 'Request aborted') => new ApiError(499, ErrorCode.ABORTED, message),
  provider: (message = 'AI provider error') => new ApiError(502, ErrorCode.PROVIDER_ERROR, message),
  internal: (message = 'Internal server error') => new ApiError(500, ErrorCode.INTERNAL, message)
};

export const isApiError = (error: unknown): error is ApiError =>
  error instanceof ApiError;
