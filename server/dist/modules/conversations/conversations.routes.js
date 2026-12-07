"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const validate_request_1 = require("../../middleware/validate-request");
const authenticate_1 = require("../../middleware/authenticate");
const asyncHandler_1 = require("../../common/utils/asyncHandler");
const conversations_controller_1 = require("./conversations.controller");
const zod_1 = require("zod");
const uuidParamsSchema = zod_1.z.object({ id: zod_1.z.string().uuid('Invalid identifier') });
const conversationQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(20),
    search: zod_1.z.string().optional(),
    sort: zod_1.z.string().optional()
});
const conversationBodySchema = zod_1.z.object({ title: zod_1.z.string().trim().min(1).max(120).optional() });
const router = (0, express_1.Router)();
router.get('/', authenticate_1.authenticate, (0, validate_request_1.validate)(conversationQuerySchema, 'query'), (0, asyncHandler_1.asyncHandler)(conversations_controller_1.listConversationsHandler));
router.post('/', authenticate_1.authenticate, (0, validate_request_1.validate)(conversationBodySchema, 'body'), (0, asyncHandler_1.asyncHandler)(conversations_controller_1.createConversationHandler));
router.get('/:id', authenticate_1.authenticate, (0, validate_request_1.validate)(uuidParamsSchema, 'params'), (0, asyncHandler_1.asyncHandler)(conversations_controller_1.getConversationHandler));
router.patch('/:id', authenticate_1.authenticate, (0, validate_request_1.validate)(uuidParamsSchema, 'params'), (0, validate_request_1.validate)(conversationBodySchema, 'body'), (0, asyncHandler_1.asyncHandler)(conversations_controller_1.updateConversationHandler));
router.delete('/:id', authenticate_1.authenticate, (0, validate_request_1.validate)(uuidParamsSchema, 'params'), (0, asyncHandler_1.asyncHandler)(conversations_controller_1.deleteConversationHandler));
router.get('/:id/messages', authenticate_1.authenticate, (0, validate_request_1.validate)(uuidParamsSchema, 'params'), (0, asyncHandler_1.asyncHandler)(conversations_controller_1.listMessagesHandler));
exports.default = router;
//# sourceMappingURL=conversations.routes.js.map