"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listModelsHandler = void 0;
const express_1 = require("express");
const asyncHandler_1 = require("../../common/utils/asyncHandler");
const authenticate_1 = require("../../middleware/authenticate");
const validate_request_1 = require("../../middleware/validate-request");
const errors_1 = require("../../common/errors");
const prisma_1 = require("../../config/prisma");
const chat_controller_1 = require("./chat.controller");
const chat_validation_1 = require("./chat.validation");
exports.listModelsHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = req.user;
    if (!user) {
        throw errors_1.errors.unauthorized();
    }
    const models = await prisma_1.prisma.aIModel.findMany({
        where: { enabled: true, visibility: 'PUBLIC', provider: { enabled: true } },
        include: { provider: true },
        orderBy: { provider: { type: 'asc' }, createdAt: 'asc' }
    });
    const response = models.map((m) => ({
        id: m.id,
        providerId: m.providerId,
        providerName: m.provider.name,
        providerType: m.provider.type,
        modelId: m.modelId,
        displayName: m.displayName,
        description: m.description,
        contextWindow: m.contextWindow ?? undefined,
        maxOutputTokens: m.maxOutputTokens ?? undefined,
        pricing: { inputPer1M: m.inputPricePer1M, outputPer1M: m.outputPricePer1M },
        enabled: m.enabled,
        streaming: m.streaming,
        capabilities: m.capabilities,
        visibility: m.visibility,
        createdAt: m.createdAt,
        updatedAt: m.updatedAt
    }));
    return res.status(200).json({ models: response });
});
const router = (0, express_1.Router)();
router.get('/models', authenticate_1.authenticate, (0, asyncHandler_1.asyncHandler)(exports.listModelsHandler));
router.post('/chat', authenticate_1.authenticate, (0, validate_request_1.validate)(chat_validation_1.chatSchema, 'body'), (0, asyncHandler_1.asyncHandler)(chat_controller_1.chatHandler));
exports.default = router;
//# sourceMappingURL=ai.routes.js.map