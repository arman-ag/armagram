"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const zod_1 = require("zod");
const errors_1 = require("../common/errors");
const logger_1 = require("../common/logger");
const logger_2 = require("../common/logger");
const statusCodeFor = (error) => {
    if (error instanceof errors_1.ApiError) {
        return error.statusCode;
    }
    if (error instanceof zod_1.ZodError) {
        return 400;
    }
    const candidate = error;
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
const errorHandler = (error, req, res, next) => {
    const requestContext = (0, logger_2.getRequestContext)();
    const requestId = requestContext?.requestId ?? 'unknown';
    const log = (0, logger_1.getLogger)('http-error');
    let statusCode = statusCodeFor(error);
    let code = 'INTERNAL';
    let message = 'Internal server error';
    let details;
    if (error instanceof errors_1.ApiError) {
        statusCode = error.statusCode;
        code = error.code;
        message = error.message;
        details = error.details;
    }
    else if (error instanceof zod_1.ZodError) {
        statusCode = 400;
        code = 'VALIDATION_ERROR';
        message = 'Validation failed';
        details = error.flatten().fieldErrors;
    }
    else if (error && typeof error === 'object') {
        const maybeError = error;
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
    const body = { error: { code, message } };
    if (details !== undefined) {
        body.error.details = details;
    }
    return res.status(statusCode).json(body);
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=error-handler.js.map