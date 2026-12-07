"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const validate_request_1 = require("../../middleware/validate-request");
const authenticate_1 = require("../../middleware/authenticate");
const asyncHandler_1 = require("../../common/utils/asyncHandler");
const chat_controller_1 = require("./chat.controller");
const chat_validation_1 = require("./chat.validation");
const router = (0, express_1.Router)();
router.post('/chat', authenticate_1.authenticate, (0, validate_request_1.validate)(chat_validation_1.chatSchema, 'body'), (0, asyncHandler_1.asyncHandler)(chat_controller_1.chatHandler));
exports.default = router;
//# sourceMappingURL=chat.routes.js.map