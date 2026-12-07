"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatNonStreamSchema = exports.chatStreamSchema = exports.chatSchema = void 0;
const zod_1 = require("zod");
exports.chatSchema = zod_1.z.object({
    conversationId: zod_1.z.string().uuid().optional(),
    message: zod_1.z.string().trim().min(1, 'Message must not be empty').max(4000, 'Message is too long'),
    modelId: zod_1.z.string().optional(),
    stream: zod_1.z.boolean().optional()
});
exports.chatStreamSchema = exports.chatSchema;
exports.chatNonStreamSchema = exports.chatSchema;
//# sourceMappingURL=chat.validation.js.map