import { Router } from 'express';
import { validate } from '../../middleware/validate-request';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { asyncHandler } from '../../common/utils/asyncHandler';
import {
  listProvidersHandler,
  createProviderHandler,
  updateProviderHandler,
  testProviderHandler,
  listModelsHandler,
  createModelHandler,
  updateModelHandler,
  listUsersHandler,
  listUsageHandler,
  updateUserLimitsHandler
} from './admin.controller';
import {
  createProviderSchema,
  updateProviderSchema,
  createModelSchema,
  updateModelSchema,
  updateUserLimitsSchema
} from './admin.validation';

const router = Router();

router.get('/providers', authenticate, authorize('ADMIN'), asyncHandler(listProvidersHandler));
router.post('/providers', authenticate, authorize('ADMIN'), validate(createProviderSchema, 'body'), asyncHandler(createProviderHandler));
router.patch('/providers/:id', authenticate, authorize('ADMIN'), validate(updateProviderSchema, 'body'), asyncHandler(updateProviderHandler));
router.post('/providers/:id/test', authenticate, authorize('ADMIN'), asyncHandler(testProviderHandler));

router.get('/models', authenticate, authorize('ADMIN'), asyncHandler(listModelsHandler));
router.post('/models', authenticate, authorize('ADMIN'), validate(createModelSchema, 'body'), asyncHandler(createModelHandler));
router.patch('/models/:id', authenticate, authorize('ADMIN'), validate(updateModelSchema, 'body'), asyncHandler(updateModelHandler));

router.get('/users', authenticate, authorize('ADMIN'), asyncHandler(listUsersHandler));
router.get('/usage', authenticate, authorize('ADMIN'), asyncHandler(listUsageHandler));
router.patch('/users/:id/limits', authenticate, authorize('ADMIN'), validate(updateUserLimitsSchema, 'body'), asyncHandler(updateUserLimitsHandler));

export default router;
