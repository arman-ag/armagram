import { prisma } from '../../config/prisma';
import { errors } from '../../common/errors';

export interface ConversationListQuery {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
}

export const listConversations = async (userId: string, query: ConversationListQuery = {}) => {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(50, Math.max(1, query.limit ?? 20));
  const where: { userId: string; deletedAt?: null; title?: { contains: string } } = {
    userId,
    deletedAt: null
  };
  if (query.search) {
    where.title = { contains: query.search };
  }
  const sortField = ['createdAt', 'updatedAt', 'title'].includes(query.sort ?? '') ? (query.sort as 'createdAt' | 'updatedAt' | 'title') : 'updatedAt';
  const orderBy = { [sortField]: 'desc' } as Record<string, 'asc' | 'desc'>;

  const [items, total] = await Promise.all([
    prisma.aIConversation.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: { _count: { select: { messages: true } } }
    }),
    prisma.aIConversation.count({ where })
  ]);

  return { items, total, page, limit };
};

export const createConversation = async (userId: string, title?: string) => {
  const conversation = await prisma.aIConversation.create({
    data: { userId, title: title ?? 'New conversation' },
    include: { _count: { select: { messages: true } } }
  });
  return conversation;
};

export const getConversation = async (userId: string, id: string) => {
  const conversation = await prisma.aIConversation.findFirst({
    where: { id, userId, deletedAt: null },
    include: { _count: { select: { messages: true } } }
  });
  if (!conversation) {
    throw errors.notFound('Conversation not found');
  }
  return conversation;
};

export const updateConversation = async (userId: string, id: string, title?: string) => {
  const conversation = await prisma.aIConversation.findFirst({
    where: { id, userId, deletedAt: null }
  });
  if (!conversation) {
    throw errors.notFound('Conversation not found');
  }
  const updated = await prisma.aIConversation.update({
    where: { id: conversation.id },
    data: { title, updatedAt: new Date() }
  });
  return updated;
};

export const deleteConversation = async (userId: string, id: string) => {
  const conversation = await prisma.aIConversation.findFirst({
    where: { id, userId, deletedAt: null }
  });
  if (!conversation) {
    throw errors.notFound('Conversation not found');
  }
  const updated = await prisma.aIConversation.update({
    where: { id: conversation.id },
    data: { deletedAt: new Date() }
  });
  return updated;
};

