"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.logout = exports.refresh = exports.login = exports.register = exports.issueTokens = exports.toPublicUser = void 0;
const argon2_1 = require("argon2");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = require("../../config/prisma");
const config_1 = require("../../config");
const errors_1 = require("../../common/errors");
const crypto_1 = require("../../common/utils/crypto");
const ACCESS_TOKEN_TTL_SECONDS = config_1.JWT_ACCESS_TTL_SECONDS;
const REFRESH_TOKEN_TTL_SECONDS = config_1.JWT_REFRESH_TTL_SECONDS;
const toPublicUser = (user) => ({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString()
});
exports.toPublicUser = toPublicUser;
const issueTokens = async (userId) => {
    const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
        throw errors_1.errors.unauthorized('User no longer exists');
    }
    const accessToken = jsonwebtoken_1.default.sign({ sub: user.id, email: user.email, role: user.role }, config_1.env.JWT_ACCESS_SECRET, { expiresIn: ACCESS_TOKEN_TTL_SECONDS });
    const refreshToken = (0, crypto_1.randomToken)(64);
    const tokenHash = (0, crypto_1.sha256)(refreshToken);
    await prisma_1.prisma.refreshToken.create({
        data: {
            userId,
            tokenHash,
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000)
        }
    });
    return { accessToken, refreshToken, accessExpiresIn: ACCESS_TOKEN_TTL_SECONDS };
};
exports.issueTokens = issueTokens;
const register = async (input) => {
    const existing = await prisma_1.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
        throw errors_1.errors.conflict('Email is already registered');
    }
    const passwordHash = await (0, argon2_1.hash)(input.password, {
        type: argon2_1.argon2id,
        timeCost: 2,
        memoryCost: 19456,
        parallelism: 1
    });
    const user = await prisma_1.prisma.user.create({
        data: {
            email: input.email,
            name: input.name,
            passwordHash,
            role: 'USER'
        }
    });
    await prisma_1.prisma.aIUserLimit.create({
        data: {
            userId: user.id,
            dailyTokenLimit: 50_000,
            monthlyTokenLimit: 1_500_000,
            maxMessageLength: 4_000,
            maxHistorySize: config_1.DEFAULT_MAX_HISTORY_SIZE,
            maxOutputTokens: 4_096,
            concurrentRequests: 3
        }
    });
    const tokens = await (0, exports.issueTokens)(user.id);
    return { user: (0, exports.toPublicUser)(user), ...tokens };
};
exports.register = register;
const login = async (input) => {
    const user = await prisma_1.prisma.user.findUnique({ where: { email: input.email } });
    if (!user) {
        throw errors_1.errors.unauthorized('Invalid credentials');
    }
    const valid = await (0, argon2_1.verify)(user.passwordHash, input.password);
    if (!valid) {
        throw errors_1.errors.unauthorized('Invalid credentials');
    }
    const tokens = await (0, exports.issueTokens)(user.id);
    const publicUser = (0, exports.toPublicUser)(user);
    return { ...tokens, user: publicUser };
};
exports.login = login;
const refresh = async (refreshToken) => {
    const tokenHash = (0, crypto_1.sha256)(refreshToken);
    const stored = await prisma_1.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
        throw errors_1.errors.unauthorized('Invalid refresh token');
    }
    const user = await prisma_1.prisma.user.findUnique({ where: { id: stored.userId } });
    if (!user) {
        throw errors_1.errors.unauthorized('Invalid refresh token');
    }
    await prisma_1.prisma.refreshToken.update({
        where: { tokenHash },
        data: { revokedAt: new Date() }
    });
    const tokens = await (0, exports.issueTokens)(user.id);
    return tokens;
};
exports.refresh = refresh;
const logout = async (userId, refreshToken) => {
    const tokenHash = (0, crypto_1.sha256)(refreshToken);
    await prisma_1.prisma.refreshToken.updateMany({
        where: { tokenHash, userId },
        data: { revokedAt: new Date() }
    });
};
exports.logout = logout;
const getMe = async (userId) => {
    const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
        throw errors_1.errors.unauthorized('User no longer exists');
    }
    return (0, exports.toPublicUser)(user);
};
exports.getMe = getMe;
//# sourceMappingURL=auth.service.js.map