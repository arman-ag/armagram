import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate-request';
import { chatHandler } from './chat.controller';
import { chatSchema } from './chat.validation';

const router = Router();

router.post('/chat', authenticate, validate(chatSchema, 'body'), asyncHandler(chatHandler));

export default router;
