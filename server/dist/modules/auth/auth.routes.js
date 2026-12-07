"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const validate_request_1 = require("../../middleware/validate-request");
const authenticate_1 = require("../../middleware/authenticate");
const auth_validation_1 = require("./auth.validation");
const asyncHandler_1 = require("../../common/utils/asyncHandler");
const auth_controller_1 = require("./auth.controller");
const router = (0, express_1.Router)();
router.post('/register', (0, validate_request_1.validate)(auth_validation_1.registerSchema, 'body'), (0, asyncHandler_1.asyncHandler)(auth_controller_1.registerHandler));
router.post('/login', (0, validate_request_1.validate)(auth_validation_1.loginSchema, 'body'), (0, asyncHandler_1.asyncHandler)(auth_controller_1.loginHandler));
router.post('/refresh', (0, validate_request_1.validate)(auth_validation_1.refreshSchema, 'body'), (0, asyncHandler_1.asyncHandler)(auth_controller_1.refreshHandler));
router.post('/logout', authenticate_1.authenticate, (0, validate_request_1.validate)(auth_validation_1.logoutSchema, 'body'), (0, asyncHandler_1.asyncHandler)(auth_controller_1.logoutHandler));
router.get('/me', authenticate_1.authenticate, (0, asyncHandler_1.asyncHandler)(auth_controller_1.meHandler));
exports.default = router;
//# sourceMappingURL=auth.routes.js.map