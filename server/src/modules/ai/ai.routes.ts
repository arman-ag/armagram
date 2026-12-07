import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate-request';
import { errors } from '../../common/errors';
import { prisma } from '../../config/prisma';
import { chatHandler } from './chat.controller';
import { chatSchema } from './chat.validation';

export const listModelsHandler = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const models = await prisma.aIModel.findMany({
    where: { enabled: true, visibility: 'PUBLIC', provider: { enabled: true } },
    include: { provider: true },
    orderBy: { provider: { type: 'asc' }, createdAt: 'asc' }
  });

  const response = models.map((m) => ({
    id: m.id,
    providerId: m.providerId,
    providerName: m.provider.name,
    providerType: m.provider.type,
    modelId: m.modelId,
    displayName: m.displayName,
    description: m.description,
    contextWindow: m.contextWindow ?? undefined,
    maxOutputTokens: m.maxOutputTokens ?? undefined,
    pricing: { inputPer1M: m.inputPricePer1M, outputPer1M: m.outputPricePer1M },
    enabled: m.enabled,
    streaming: m.streaming,
    capabilities: m.capabilities,
    visibility: m.visibility,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt
  }));

  return res.status(200).json({ models: response });
});

const router = Router();

router.get('/models', authenticate, asyncHandler(listModelsHandler));
router.post('/chat', authenticate, validate(chatSchema, 'body'), asyncHandler(chatHandler));

export default router;
