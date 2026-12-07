"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logError = exports.logInfo = exports.getLogger = exports.getRequestContext = exports.runWithRequestContext = exports.generateRequestId = exports.logger = void 0;
const pino_1 = __importDefault(require("pino"));
const node_async_hooks_1 = require("node:async_hooks");
const config_1 = require("../../config");
const asyncLocalStorage = new node_async_hooks_1.AsyncLocalStorage();
exports.logger = (0, pino_1.default)({
    level: config_1.env.LOG_LEVEL,
    base: { service: 'armagaram-server' },
    timestamp: pino_1.default.stdTimeFunctions.isoTime
});
const generateRequestId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
exports.generateRequestId = generateRequestId;
const runWithRequestContext = async (requestId, fn) => asyncLocalStorage.run({ requestId }, fn);
exports.runWithRequestContext = runWithRequestContext;
const getRequestContext = () => asyncLocalStorage.getStore();
exports.getRequestContext = getRequestContext;
const getLogger = (scope) => exports.logger.child({ scope });
exports.getLogger = getLogger;
const logInfo = (scope, message, context) => exports.logger.info({ scope, ...context }, message);
exports.logInfo = logInfo;
const logError = (scope, message, error, context) => {
    exports.logger.error({ scope, err: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : error, ...context }, message);
};
exports.logError = logError;
//# sourceMappingURL=index.js.map