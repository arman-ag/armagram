"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listMessagesHandler = exports.deleteConversationHandler = exports.updateConversationHandler = exports.getConversationHandler = exports.createConversationHandler = exports.listConversationsHandler = void 0;
const asyncHandler_1 = require("../../common/utils/asyncHandler");
const errors_1 = require("../../common/errors");
const conversations_service_1 = require("./conversations.service");
const messages_service_1 = require("../messages/messages.service");
exports.listConversationsHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = req.user;
    if (!user) {
        throw errors_1.errors.unauthorized();
    }
    const { page, limit, search, sort } = (req.validated ?? {});
    const result = await (0, conversations_service_1.listConversations)(user.id, { page, limit, search, sort });
    return res.status(200).json({ conversations: result.items, total: result.total, page: result.page, limit: result.limit });
});
exports.createConversationHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = req.user;
    if (!user) {
        throw errors_1.errors.unauthorized();
    }
    const { title } = (req.validated ?? {});
    const conversation = await (0, conversations_service_1.createConversation)(user.id, title);
    return res.status(201).json(conversation);
});
exports.getConversationHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = req.user;
    if (!user) {
        throw errors_1.errors.unauthorized();
    }
    const { id } = req.params;
    const conversation = await (0, conversations_service_1.getConversation)(user.id, id);
    return res.status(200).json(conversation);
});
exports.updateConversationHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = req.user;
    if (!user) {
        throw errors_1.errors.unauthorized();
    }
    const { id } = req.params;
    const { title } = (req.validated ?? {});
    const conversation = await (0, conversations_service_1.updateConversation)(user.id, id, title);
    return res.status(200).json(conversation);
});
exports.deleteConversationHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = req.user;
    if (!user) {
        throw errors_1.errors.unauthorized();
    }
    const { id } = req.params;
    const conversation = await (0, conversations_service_1.deleteConversation)(user.id, id);
    return res.status(200).json({ id: conversation.id, deletedAt: conversation.deletedAt });
});
exports.listMessagesHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = req.user;
    if (!user) {
        throw errors_1.errors.unauthorized();
    }
    const { id } = req.params;
    const { conversation, messages } = await (0, messages_service_1.listMessagesForUser)(user.id, id);
    return res.status(200).json({ conversationId: conversation.id, messages });
});
//# sourceMappingURL=conversations.controller.js.map