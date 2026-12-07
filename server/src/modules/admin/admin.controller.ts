import { Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { errors } from '../../common/errors';
import { getLogger } from '../../common/logger';
import { prisma } from '../../config/prisma';
import {
  listProviders as listProvidersService,
  createProvider as createProviderService,
  updateProvider as updateProviderService,
  testProviderConnection,
  listModels as listModelsService,
  createModel as createModelService,
  updateModel as updateModelService,
  listUsers as listUsersService,
  listUsage as listUsageService,
  updateUserLimits,
  createAuditLog
} from './admin.service';

const log = getLogger('admin');

export const listProvidersHandler = asyncHandler(async (req, res) => {
  const providers = await listProvidersService();
  return res.status(200).json({ providers });
});

export const createProviderHandler = asyncHandler(async (req, res) => {
  const admin = req.user;
  if (!admin) {
    throw errors.unauthorized();
  }
  const provider = await createProviderService({
    name: req.body.name,
    type: req.body.type,
    baseUrl: req.body.baseUrl,
    apiKey: req.body.apiKey,
    enabled: req.body.enabled
  });
  await createAuditLog(admin.id, 'PROVIDER_CREATE', 'AIProvider', provider.id, { name: provider.name });
  const { apiKeyEnc: _apiKey, ...safeProvider } = provider;
  return res.status(201).json({ provider: safeProvider });
});

export const updateProviderHandler = asyncHandler(async (req, res) => {
  const admin = req.user;
  if (!admin) {
    throw errors.unauthorized();
  }
  const provider = await updateProviderService(req.params.id, req.body);
  await createAuditLog(admin.id, 'PROVIDER_UPDATE', 'AIProvider', req.params.id, { name: provider.name });
  const { apiKeyEnc: _apiKey, ...safeProvider } = provider;
  return res.status(200).json({ provider: safeProvider });
});

export const testProviderHandler = asyncHandler(async (req, res) => {
  const result = await testProviderConnection(req.params.id);
  return res.status(200).json(result);
});

export const listModelsHandler = asyncHandler(async (req, res) => {
  const models = await listModelsService();
  return res.status(200).json({ models });
});

export const createModelHandler = asyncHandler(async (req, res) => {
  const admin = req.user;
  if (!admin) {
    throw errors.unauthorized();
  }
  const model = await createModelService(req.body);
  await createAuditLog(admin.id, 'MODEL_CREATE', 'AIModel', model.id, { modelId: model.modelId });
  return res.status(201).json({ model });
});

export const updateModelHandler = asyncHandler(async (req, res) => {
  const admin = req.user;
  if (!admin) {
    throw errors.unauthorized();
  }
  const model = await updateModelService(req.params.id, req.body);
  await createAuditLog(admin.id, 'MODEL_UPDATE', 'AIModel', req.params.id, { modelId: model.modelId });
  return res.status(200).json({ model });
});

export const listUsersHandler = asyncHandler(async (req, res) => {
  const users = await listUsersService();
  return res.status(200).json({ users });
});

export const listUsageHandler = asyncHandler(async (req, res) => {
  const usage = await listUsageService();
  return res.status(200).json({ usage });
});

export const updateUserLimitsHandler = asyncHandler(async (req, res) => {
  const admin = req.user;
  if (!admin) {
    throw errors.unauthorized();
  }
  const limits = await updateUserLimits(req.params.id, req.body);
  await createAuditLog(admin.id, 'USER_LIMITS_UPDATE', 'AIUserLimit', req.params.id, { limits: req.body });
  return res.status(200).json({ limits });
});
