import { Router } from 'express';
import { validate } from '../../middleware/validate-request';
import { authenticate } from '../../middleware/authenticate';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { chatHandler } from './chat.controller';
import { chatSchema } from './chat.validation';

const router = Router();

router.post('/chat', authenticate, validate(chatSchema, 'body'), asyncHandler(chatHandler));

export default router;
