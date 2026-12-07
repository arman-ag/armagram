"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = void 0;
/**
 * Validates req[source] (body | query | params) against the provided Zod schema.
 * On success the parsed (and coerced) value replaces the original value.
 */
const validate = (schema, source = 'body') => (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
        return res.status(400).json({
            error: {
                code: 'VALIDATION_ERROR',
                message: 'Validation failed',
                details: result.error.flatten().fieldErrors
            }
        });
    }
    req.validated = result.data;
    req[source] = result.data;
    return next();
};
exports.validate = validate;
//# sourceMappingURL=validate-request.js.map