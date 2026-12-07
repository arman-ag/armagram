import { Router } from 'express';
import { validate } from '../../middleware/validate-request';
import { authenticate } from '../../middleware/authenticate';
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema
} from './auth.validation';
import { asyncHandler } from '../../common/utils/asyncHandler';
import {
  registerHandler,
  loginHandler,
  refreshHandler,
  logoutHandler,
  meHandler
} from './auth.controller';

const router = Router();

router.post('/register', validate(registerSchema, 'body'), asyncHandler(registerHandler));
router.post('/login', validate(loginSchema, 'body'), asyncHandler(loginHandler));
router.post('/refresh', validate(refreshSchema, 'body'), asyncHandler(refreshHandler));
router.post('/logout', authenticate, validate(logoutSchema, 'body'), asyncHandler(logoutHandler));
router.get('/me', authenticate, asyncHandler(meHandler));

export default router;
