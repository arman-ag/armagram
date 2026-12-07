"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatHandler = void 0;
const asyncHandler_1 = require("../../common/utils/asyncHandler");
const errors_1 = require("../../common/errors");
const logger_1 = require("../../common/logger");
const chat_service_1 = require("./chat.service");
const log = (0, logger_1.getLogger)('ai-chat');
const sendSseEvent = (res, event) => {
    res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
};
exports.chatHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = req.user;
    if (!user) {
        throw errors_1.errors.unauthorized();
    }
    const { conversationId, message, modelId, stream } = (req.validated ?? {});
    const ctx = await (0, chat_service_1.prepareChat)({
        userId: user.id,
        conversationId,
        message,
        modelId,
        userRole: user.role
    });
    if (stream) {
        res.status(200);
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders?.();
        let errorEvent;
        for await (const event of (0, chat_service_1.executeAssistantStream)(ctx)) {
            sendSseEvent(res, event);
            if (event.type === 'error') {
                errorEvent = event;
            }
        }
        if (errorEvent) {
            return res.end();
        }
        return res.end();
    }
    const result = await (0, chat_service_1.executeAssistant)(ctx);
    return res.status(200).json({
        conversationId: result.conversationId,
        assistantMessageId: result.assistantMessageId,
        content: result.content,
        usage: result.usage,
        costUsd: result.costUsd,
        modelId: result.modelId
    });
});
//# sourceMappingURL=chat.controller.js.map