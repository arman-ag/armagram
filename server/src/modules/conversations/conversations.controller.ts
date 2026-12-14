import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { errors } from '../../common/errors';
import { listConversations, listConversationHistories, linkConversationClientKeys, createConversation, getConversation, updateConversation, deleteConversation } from './conversations.service';
import { listMessagesForUser } from '../messages/messages.service';

export const listConversationHistoriesHandler = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const { clientKey } = (req.validated ?? {}) as { clientKey?: string };
  const histories = await listConversationHistories(user.id, clientKey);
  return res.status(200).json({ histories });
});

export const linkConversationHistoriesHandler = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const { links } = (req.validated ?? {}) as { links: { clientKey: string; conversationId: string }[] };
  const linked = await linkConversationClientKeys(user.id, links);
  return res.status(200).json({ linked });
});

export const listConversationsHandler = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const { page, limit, search, sort } = (req.validated ?? {}) as { page?: number; limit?: number; search?: string; sort?: string };
  const result = await listConversations(user.id, { page, limit, search, sort });
  return res.status(200).json({ conversations: result.items, total: result.total, page: result.page, limit: result.limit });
});

export const createConversationHandler = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const { title } = (req.validated ?? {}) as { title?: string };
  const conversation = await createConversation(user.id, title);
  return res.status(201).json(conversation);
});

export const getConversationHandler = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const { id } = req.params as { id: string };
  const conversation = await getConversation(user.id, id);
  return res.status(200).json(conversation);
});

export const updateConversationHandler = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const { id } = req.params as { id: string };
  const { title } = (req.validated ?? {}) as { title?: string };
  const conversation = await updateConversation(user.id, id, title);
  return res.status(200).json(conversation);
});

export const deleteConversationHandler = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const { id } = req.params as { id: string };
  const conversation = await deleteConversation(user.id, id);
  return res.status(200).json({ id: conversation.id, deletedAt: conversation.deletedAt });
});

export const listMessagesHandler = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    throw errors.unauthorized();
  }
  const { id } = req.params as { id: string };
  const { conversation, messages } = await listMessagesForUser(user.id, id);
  return res.status(200).json({ conversationId: conversation.id, messages });
});
