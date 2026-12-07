"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = require("../config/prisma");
const config_1 = require("../config");
const errors_1 = require("../common/errors");
const logger_1 = require("../common/logger");
const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw errors_1.errors.unauthorized('Missing or malformed Authorization header');
        }
        const token = authHeader.slice('Bearer '.length).trim();
        const decoded = jsonwebtoken_1.default.verify(token, config_1.env.JWT_ACCESS_SECRET);
        if (!decoded.sub) {
            throw errors_1.errors.unauthorized('Invalid token payload');
        }
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: decoded.sub },
            select: { id: true, email: true, name: true, role: true, createdAt: true, updatedAt: true }
        });
        if (!user) {
            throw errors_1.errors.unauthorized('User no longer exists');
        }
        req.user = {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role
        };
        next();
    }
    catch (error) {
        const logger = (0, logger_1.getLogger)('auth');
        if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
            return next(errors_1.errors.tokenExpired('Access token expired'));
        }
        if (error instanceof jsonwebtoken_1.default.JsonWebTokenError) {
            return next(errors_1.errors.unauthorized('Invalid access token'));
        }
        return next(error);
    }
};
exports.authenticate = authenticate;
//# sourceMappingURL=authenticate.js.map