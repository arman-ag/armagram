"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMeHandler = void 0;
const express_1 = require("express");
const asyncHandler_1 = require("../../common/utils/asyncHandler");
const authenticate_1 = require("../../middleware/authenticate");
const logger_1 = require("../../common/logger");
const prisma_1 = require("../../config/prisma");
const errors_1 = require("../../common/errors");
const log = (0, logger_1.getLogger)('users');
exports.getMeHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = req.user;
    if (!user) {
        throw errors_1.errors.unauthorized();
    }
    const profile = await prisma_1.prisma.user.findUnique({ where: { id: user.id } });
    if (!profile) {
        throw errors_1.errors.notFound('User not found');
    }
    return res.status(200).json({
        user: {
            id: profile.id,
            email: profile.email,
            name: profile.name,
            role: profile.role,
            createdAt: profile.createdAt,
            updatedAt: profile.updatedAt
        }
    });
});
const router = (0, express_1.Router)();
router.get('/me', authenticate_1.authenticate, (0, asyncHandler_1.asyncHandler)(exports.getMeHandler));
exports.default = router;
//# sourceMappingURL=users.routes.js.map