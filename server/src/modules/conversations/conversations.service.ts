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

export interface ConversationHistory {
  conversationId: string;
  clientKey: string;
  messages: { id: string; role: string; content: string; createdAt: Date }[];
}

/**
 * One-time migration helper: attaches a client-side conversation key (e.g. a
 * contact phone number) to an existing conversation that was created before
 * client keys existed. Ownership is enforced in the update filter, so a user
 * can only claim their own conversations.
 */
export const linkConversationClientKeys = async (
  userId: string,
  links: { clientKey: string; conversationId: string }[]
): Promise<number> => {
  let linked = 0;
  for (const link of links) {
    const result = await prisma.aIConversation.updateMany({
      where: { id: link.conversationId, userId, deletedAt: null, clientKey: null },
      data: { clientKey: link.clientKey }
    });
    linked += result.count;
  }
  return linked;
};

/**
 * Returns persisted chat history grouped by the client-side conversation key
 * (for this app: the contact's phone number). This lets the frontend rebuild
 * the chat after a logout/login or on a different device.
 */
export const listConversationHistories = async (userId: string, clientKey?: string): Promise<ConversationHistory[]> => {
  const conversations = await prisma.aIConversation.findMany({
    where: {
      userId,
      deletedAt: null,
      ...(clientKey ? { clientKey } : { clientKey: { not: null } })
    },
    orderBy: { updatedAt: 'desc' }
  });

  if (conversations.length === 0) {
    return [];
  }

  const messages = await prisma.aIMessage.findMany({
    where: { conversationId: { in: conversations.map((conversation) => conversation.id) } },
    orderBy: [{ conversationId: 'asc' }, { index: 'asc' }]
  });

  const grouped = new Map<string, ConversationHistory['messages']>();
  for (const message of messages) {
    const bucket = grouped.get(message.conversationId) ?? [];
    bucket.push({
      id: message.id,
      role: message.role,
      content: message.content,
      createdAt: message.createdAt
    });
    grouped.set(message.conversationId, bucket);
  }

  return conversations
    .filter((conversation): conversation is typeof conversation & { clientKey: string } => Boolean(conversation.clientKey))
    .map((conversation) => ({
      conversationId: conversation.id,
      clientKey: conversation.clientKey,
      messages: grouped.get(conversation.id) ?? []
    }));
};

