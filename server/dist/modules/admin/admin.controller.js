"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateUserLimitsHandler = exports.listUsageHandler = exports.listUsersHandler = exports.updateModelHandler = exports.createModelHandler = exports.listModelsHandler = exports.testProviderHandler = exports.updateProviderHandler = exports.createProviderHandler = exports.listProvidersHandler = void 0;
const asyncHandler_1 = require("../../common/utils/asyncHandler");
const errors_1 = require("../../common/errors");
const logger_1 = require("../../common/logger");
const admin_service_1 = require("./admin.service");
const log = (0, logger_1.getLogger)('admin');
exports.listProvidersHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const providers = await (0, admin_service_1.listProviders)();
    return res.status(200).json({ providers });
});
exports.createProviderHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const admin = req.user;
    if (!admin) {
        throw errors_1.errors.unauthorized();
    }
    const provider = await (0, admin_service_1.createProvider)({
        name: req.body.name,
        type: req.body.type,
        baseUrl: req.body.baseUrl,
        apiKey: req.body.apiKey,
        enabled: req.body.enabled
    });
    await (0, admin_service_1.createAuditLog)(admin.id, 'PROVIDER_CREATE', 'AIProvider', provider.id, { name: provider.name });
    const { apiKeyEnc: _apiKey, ...safeProvider } = provider;
    return res.status(201).json({ provider: safeProvider });
});
exports.updateProviderHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const admin = req.user;
    if (!admin) {
        throw errors_1.errors.unauthorized();
    }
    const provider = await (0, admin_service_1.updateProvider)(req.params.id, req.body);
    await (0, admin_service_1.createAuditLog)(admin.id, 'PROVIDER_UPDATE', 'AIProvider', req.params.id, { name: provider.name });
    const { apiKeyEnc: _apiKey, ...safeProvider } = provider;
    return res.status(200).json({ provider: safeProvider });
});
exports.testProviderHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const result = await (0, admin_service_1.testProviderConnection)(req.params.id);
    return res.status(200).json(result);
});
exports.listModelsHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const models = await (0, admin_service_1.listModels)();
    return res.status(200).json({ models });
});
exports.createModelHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const admin = req.user;
    if (!admin) {
        throw errors_1.errors.unauthorized();
    }
    const model = await (0, admin_service_1.createModel)(req.body);
    await (0, admin_service_1.createAuditLog)(admin.id, 'MODEL_CREATE', 'AIModel', model.id, { modelId: model.modelId });
    return res.status(201).json({ model });
});
exports.updateModelHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const admin = req.user;
    if (!admin) {
        throw errors_1.errors.unauthorized();
    }
    const model = await (0, admin_service_1.updateModel)(req.params.id, req.body);
    await (0, admin_service_1.createAuditLog)(admin.id, 'MODEL_UPDATE', 'AIModel', req.params.id, { modelId: model.modelId });
    return res.status(200).json({ model });
});
exports.listUsersHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const users = await (0, admin_service_1.listUsers)();
    return res.status(200).json({ users });
});
exports.listUsageHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const usage = await (0, admin_service_1.listUsage)();
    return res.status(200).json({ usage });
});
exports.updateUserLimitsHandler = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const admin = req.user;
    if (!admin) {
        throw errors_1.errors.unauthorized();
    }
    const limits = await (0, admin_service_1.updateUserLimits)(req.params.id, req.body);
    await (0, admin_service_1.createAuditLog)(admin.id, 'USER_LIMITS_UPDATE', 'AIUserLimit', req.params.id, { limits: req.body });
    return res.status(200).json({ limits });
});
//# sourceMappingURL=admin.controller.js.map