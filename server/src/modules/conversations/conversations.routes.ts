import { Router } from 'express';
import { validate } from '../../middleware/validate-request';
import { authenticate } from '../../middleware/authenticate';
import { asyncHandler } from '../../common/utils/asyncHandler';
import {
  listConversationsHandler,
  listConversationHistoriesHandler,
  linkConversationHistoriesHandler,
  createConversationHandler,
  getConversationHandler,
  updateConversationHandler,
  deleteConversationHandler,
  listMessagesHandler
} from './conversations.controller';
import { z } from 'zod';

const uuidParamsSchema = z.object({ id: z.string().uuid('Invalid identifier') });
const conversationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().optional(),
  sort: z.string().optional()
});
const conversationHistoryQuerySchema = z.object({
  clientKey: z.string().trim().min(1).max(100).optional()
});
const linkConversationHistorySchema = z.object({
  links: z
    .array(
      z.object({
        clientKey: z.string().trim().min(1).max(100),
        conversationId: z.string().uuid('Invalid identifier')
      })
    )
    .min(1)
    .max(50)
});
const conversationBodySchema = z.object({ title: z.string().trim().min(1).max(120).optional() });

const router = Router();

router.get('/', authenticate, validate(conversationQuerySchema, 'query'), asyncHandler(listConversationsHandler));
router.get('/history', authenticate, validate(conversationHistoryQuerySchema, 'query'), asyncHandler(listConversationHistoriesHandler));
router.post('/history/link', authenticate, validate(linkConversationHistorySchema, 'body'), asyncHandler(linkConversationHistoriesHandler));
router.post('/', authenticate, validate(conversationBodySchema, 'body'), asyncHandler(createConversationHandler));
router.get('/:id', authenticate, validate(uuidParamsSchema, 'params'), asyncHandler(getConversationHandler));
router.patch('/:id', authenticate, validate(uuidParamsSchema, 'params'), validate(conversationBodySchema, 'body'), asyncHandler(updateConversationHandler));
router.delete('/:id', authenticate, validate(uuidParamsSchema, 'params'), asyncHandler(deleteConversationHandler));
router.get('/:id/messages', authenticate, validate(uuidParamsSchema, 'params'), asyncHandler(listMessagesHandler));

export default router;
