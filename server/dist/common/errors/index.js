"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isApiError = exports.errors = exports.ApiError = exports.ErrorCode = void 0;
var ErrorCode;
(function (ErrorCode) {
    ErrorCode["VALIDATION_ERROR"] = "VALIDATION_ERROR";
    ErrorCode["UNAUTHORIZED"] = "UNAUTHORIZED";
    ErrorCode["TOKEN_EXPIRED"] = "TOKEN_EXPIRED";
    ErrorCode["FORBIDDEN"] = "FORBIDDEN";
    ErrorCode["NOT_FOUND"] = "NOT_FOUND";
    ErrorCode["CONFLICT"] = "CONFLICT";
    ErrorCode["QUOTA_EXCEEDED"] = "QUOTA_EXCEEDED";
    ErrorCode["RATE_LIMIT_EXCEEDED"] = "RATE_LIMIT_EXCEEDED";
    ErrorCode["PAYLOAD_TOO_LARGE"] = "PAYLOAD_TOO_LARGE";
    ErrorCode["ABORTED"] = "ABORTED";
    ErrorCode["PROVIDER_ERROR"] = "PROVIDER_ERROR";
    ErrorCode["PROVIDER_UNAVAILABLE"] = "PROVIDER_UNAVAILABLE";
    ErrorCode["INTERNAL"] = "INTERNAL";
})(ErrorCode || (exports.ErrorCode = ErrorCode = {}));
class ApiError extends Error {
    statusCode;
    code;
    details;
    constructor(statusCode, code, message, details) {
        super(message);
        this.name = 'ApiError';
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
    }
}
exports.ApiError = ApiError;
exports.errors = {
    badRequest: (message = 'Invalid request', details) => new ApiError(400, ErrorCode.VALIDATION_ERROR, message, details),
    unauthorized: (message = 'Unauthorized') => new ApiError(401, ErrorCode.UNAUTHORIZED, message),
    tokenExpired: (message = 'Token expired') => new ApiError(401, ErrorCode.TOKEN_EXPIRED, message),
    forbidden: (message = 'Forbidden') => new ApiError(403, ErrorCode.FORBIDDEN, message),
    notFound: (message = 'Resource not found') => new ApiError(404, ErrorCode.NOT_FOUND, message),
    conflict: (message = 'Conflict') => new ApiError(409, ErrorCode.CONFLICT, message),
    quotaExceeded: (message = 'Quota exceeded') => new ApiError(429, ErrorCode.QUOTA_EXCEEDED, message),
    rateLimitExceeded: (message = 'Rate limit exceeded') => new ApiError(429, ErrorCode.RATE_LIMIT_EXCEEDED, message),
    payloadTooLarge: (message = 'Payload too large') => new ApiError(413, ErrorCode.PAYLOAD_TOO_LARGE, message),
    aborted: (message = 'Request aborted') => new ApiError(499, ErrorCode.ABORTED, message),
    provider: (message = 'AI provider error') => new ApiError(502, ErrorCode.PROVIDER_ERROR, message),
    internal: (message = 'Internal server error') => new ApiError(500, ErrorCode.INTERNAL, message)
};
const isApiError = (error) => error instanceof ApiError;
exports.isApiError = isApiError;
//# sourceMappingURL=index.js.map