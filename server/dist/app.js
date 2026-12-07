"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = void 0;
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const cors_1 = __importDefault(require("cors"));
const express_2 = require("express");
const config_1 = require("./config");
const error_handler_1 = require("./middleware/error-handler");
const rate_limit_1 = require("./middleware/rate-limit");
const authenticate_1 = require("./middleware/authenticate");
const authorize_1 = require("./middleware/authorize");
const health_controller_1 = require("./modules/health/health.controller");
const auth_routes_1 = __importDefault(require("./modules/auth/auth.routes"));
const ai_routes_1 = __importDefault(require("./modules/ai/ai.routes"));
const conversations_routes_1 = __importDefault(require("./modules/conversations/conversations.routes"));
const users_routes_1 = __importDefault(require("./modules/users/users.routes"));
const usage_routes_1 = __importDefault(require("./modules/usage/usage.routes"));
const admin_routes_1 = __importDefault(require("./modules/admin/admin.routes"));
const createApp = () => {
    const app = (0, express_1.default)();
    app.use((0, helmet_1.default)());
    app.use((0, cors_1.default)({
        origin: config_1.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean),
        credentials: true
    }));
    app.use((0, express_2.json)({ limit: '1mb' }));
    app.use((0, express_2.urlencoded)({ extended: false, limit: '1mb' }));
    app.use('/api', rate_limit_1.globalLimiter);
    app.get('/api/v1/health', health_controller_1.getHealth);
    app.use('/api/v1/auth', rate_limit_1.authLimiter, auth_routes_1.default);
    app.use('/api/v1/ai', rate_limit_1.aiChatLimiter, ai_routes_1.default);
    app.use('/api/v1/conversations', conversations_routes_1.default);
    app.use('/api/v1/users', users_routes_1.default);
    app.use('/api/v1/usage', usage_routes_1.default);
    app.use('/api/v1/admin', authenticate_1.authenticate, (0, authorize_1.authorize)('ADMIN'), admin_routes_1.default);
    app.use(error_handler_1.errorHandler);
    return app;
};
exports.createApp = createApp;
//# sourceMappingURL=app.js.map