"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const asyncHandler_1 = require("../../common/utils/asyncHandler");
const authenticate_1 = require("../../middleware/authenticate");
const usage_service_1 = require("./usage.service");
const errors_1 = require("../../common/errors");
const router = (0, express_1.Router)();
router.get('/me', authenticate_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = req.user;
    if (!user) {
        throw errors_1.errors.unauthorized();
    }
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const [daily, monthly] = await Promise.all([
        (0, usage_service_1.getTokenUsageSince)(user.id, startOfDay),
        (0, usage_service_1.getTokenUsageSince)(user.id, startOfMonth)
    ]);
    return res.status(200).json({ usage: { daily, monthly } });
}));
exports.default = router;
//# sourceMappingURL=usage.routes.js.map