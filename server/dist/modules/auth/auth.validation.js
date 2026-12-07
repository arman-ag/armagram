"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logoutSchema = exports.refreshSchema = exports.loginSchema = exports.registerSchema = exports.emailSchema = void 0;
const zod_1 = require("zod");
exports.emailSchema = zod_1.z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Invalid email address');
exports.registerSchema = zod_1.z.object({
    email: exports.emailSchema,
    name: zod_1.z.string().trim().min(1).max(80).optional(),
    password: zod_1.z.string().min(8, 'Password must be at least 8 characters long').max(128)
});
exports.loginSchema = zod_1.z.object({
    email: exports.emailSchema,
    password: zod_1.z.string().min(1, 'Password is required')
});
exports.refreshSchema = zod_1.z.object({
    refreshToken: zod_1.z.string().min(1, 'Refresh token is required')
});
exports.logoutSchema = zod_1.z.object({});
//# sourceMappingURL=auth.validation.js.map