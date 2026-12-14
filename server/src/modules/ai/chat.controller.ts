import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { errors } from '../../common/errors';
import { getLogger } from '../../common/logger';
import { prepareChat, executeAssistant, executeAssistantStream } from './chat.service';
import { AIStreamEvent } from './providers';
import { ChatExecutionResult } from './chat.service';

const log = getLogger('ai-chat');

const sendSseEvent = (res: Response, event: AIStreamEvent): void => {
  res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
};

export const chatHandler = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const { conversationId, clientKey, character, message, stream } = (req.validated ?? {}) as {
    conversationId?: string;
    clientKey?: string;
    character?: { name: string; username?: string; bio?: string };
    message: string;
    stream?: boolean;
  };

  const ctx = await prepareChat({
    userId: user.id,
    conversationId,
    clientKey,
    character,
    message
  });

  if (stream) {
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    let errorEvent: AIStreamEvent | undefined;
    for await (const event of executeAssistantStream(ctx)) {
      sendSseEvent(res, event);
      if (event.type === 'error') {
        errorEvent = event;
      }
    }
    if (errorEvent) {
      return res.end();
    }
    return res.end();
  }

  const result: ChatExecutionResult = await executeAssistant(ctx);
  return res.status(200).json({
    conversationId: result.conversationId,
    assistantMessageId: result.assistantMessageId,
    content: result.content,
    usage: result.usage,
    costUsd: result.costUsd,
    modelId: result.modelId
  });
});
