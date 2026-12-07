"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.meHandler = exports.logoutHandler = exports.refreshHandler = exports.loginHandler = exports.registerHandler = void 0;
const asyncHandler_1 = require("../../common/utils/asyncHandler");
const errors_1 = require("../../common/errors");
const logger_1 = require("../../common/logger");
const auth_service_1 = require("./auth.service");
const logger = (0, logger_1.getLogger)('auth-controller');
exports.registerHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const result = await (0, auth_service_1.register)({
        email: req.body.email,
        name: req.body.name,
        password: req.body.password
    });
    return res.status(201).json({ user: result.user, accessToken: result.accessToken, refreshToken: result.refreshToken });
});
exports.loginHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const tokens = await (0, auth_service_1.login)({ email: req.body.email, password: req.body.password });
    return res.status(200).json({
        user: tokens.user,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken
    });
});
exports.refreshHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        throw errors_1.errors.unauthorized('Refresh token is required');
    }
    const tokens = await (0, auth_service_1.refresh)(refreshToken);
    return res.status(200).json(tokens);
});
exports.logoutHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { refreshToken } = req.body;
    if (req.user) {
        if (refreshToken) {
            await (0, auth_service_1.logout)(req.user.id, refreshToken);
        }
        else {
            // revoke every refresh token of the user (best effort full logout)
            const { prisma } = await Promise.resolve().then(() => __importStar(require('../../config/prisma')));
            await prisma.refreshToken.updateMany({
                where: { userId: req.user.id, revokedAt: null },
                data: { revokedAt: new Date() }
            });
        }
    }
    return res.status(200).json({ success: true });
});
exports.meHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = await (0, auth_service_1.getMe)(req.user.id);
    return res.status(200).json({ user });
});
//# sourceMappingURL=auth.controller.js.map