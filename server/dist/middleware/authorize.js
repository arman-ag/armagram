"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorize = void 0;
const errors_1 = require("../common/errors");
const authorize = (...roles) => (req, res, next) => {
    if (!req.user) {
        return next(errors_1.errors.unauthorized());
    }
    if (!roles.includes(req.user.role)) {
        return next(errors_1.errors.forbidden('Insufficient permissions'));
    }
    return next();
};
exports.authorize = authorize;
//# sourceMappingURL=authorize.js.map