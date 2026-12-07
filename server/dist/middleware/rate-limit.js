"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiChatLimiter = exports.authLimiter = exports.globalLimiter = void 0;
const express_rate_limit_1 = require("express-rate-limit");
const config_1 = require("../config");
const rateLimitResponse = (req, res, _next, options) => {
    res.status(options.statusCode).json({
        error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests, please try again later'
        }
    });
};
exports.globalLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 15 * 60 * 1000,
    limit: config_1.env.RATE_LIMIT_GLOBAL,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: rateLimitResponse
});
exports.authLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 15 * 60 * 1000,
    limit: config_1.env.RATE_LIMIT_AUTH,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: rateLimitResponse
});
exports.aiChatLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 60 * 1000,
    limit: config_1.env.RATE_LIMIT_AI,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: rateLimitResponse
});
//# sourceMappingURL=rate-limit.js.map