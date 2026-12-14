import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app';
import { env } from '../src/config';
import { prisma } from '../src/config/prisma';
vi.mock('../src/config/prisma', () => ({
  prisma: {
    user: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn(), update: vi.fn() },
    refreshToken: { create: vi.fn(), findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    aIUserLimit: { create: vi.fn(), findUnique: vi.fn() },
    aIMessage: { create: vi.fn(), count: vi.fn(), findMany: vi.fn() },
    aIConversation: { create: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    aIModel: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn() },
    aIProvider: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    aIUsage: { aggregate: vi.fn(), create: vi.fn(), groupBy: vi.fn() },
    adminAuditLog: { create: vi.fn() }
  }
}));

const app = createApp();
const tokenFor = (userId: string, role: 'USER' | 'ADMIN' = 'USER') =>
  jwt.sign({ sub: userId, email: 'user@test.com', role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });

describe('Conversation module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 'user-1',
      email: 'user@test.com',
      name: 'User',
      role: 'USER',
      createdAt: new Date(),
      updatedAt: new Date()
    } as never);
  });

  it('returns 404 when a conversation belongs to another user (IDOR protection)', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 'user-2',
      email: 'user2@test.com',
      name: 'User Two',
      role: 'USER',
      createdAt: new Date(),
      updatedAt: new Date()
    } as never);
    vi.mocked(prisma.aIConversation.findFirst).mockResolvedValue(null as never);

    const response = await request(app)
      .get('/api/v1/conversations/11111111-1111-1111-1111-111111111111')
      .set('Authorization', `Bearer ${tokenFor('user-2')}`);

    expect(response.status).toBe(404);
    expect(prisma.aIConversation.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ id: '11111111-1111-1111-1111-111111111111', userId: 'user-2', deletedAt: null }) })
    );
  });

  it('returns the conversation for its owner', async () => {
    vi.mocked(prisma.aIConversation.findFirst).mockResolvedValue({
      id: '11111111-1111-1111-1111-111111111111',
      userId: 'user-1',
      title: 'Hello',
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null
    } as never);

    const response = await request(app)
      .get('/api/v1/conversations/11111111-1111-1111-1111-111111111111')
      .set('Authorization', `Bearer ${tokenFor('user-1')}`);

    expect(response.status).toBe(200);
    expect(response.body.id).toBe('11111111-1111-1111-1111-111111111111');
  });

  it('soft deletes a conversation of its owner', async () => {
    vi.mocked(prisma.aIConversation.findFirst).mockResolvedValue({
      id: '11111111-1111-1111-1111-111111111111',
      userId: 'user-1',
      deletedAt: null
    } as never);
    vi.mocked(prisma.aIConversation.update).mockResolvedValue({
      id: '11111111-1111-1111-1111-111111111111',
      deletedAt: new Date()
    } as never);

    const response = await request(app)
      .delete('/api/v1/conversations/11111111-1111-1111-1111-111111111111')
      .set('Authorization', `Bearer ${tokenFor('user-1')}`);

    expect(response.status).toBe(200);
    expect(prisma.aIConversation.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: '11111111-1111-1111-1111-111111111111' }, data: expect.objectContaining({ deletedAt: expect.any(Date) }) })
    );
  });

  it('returns persisted chat history grouped by client key for the current user', async () => {
    vi.mocked(prisma.aIConversation.findMany).mockResolvedValue([
      {
        id: '22222222-2222-2222-2222-222222222222',
        userId: 'user-1',
        clientKey: '+989120000001',
        title: 'Hello',
        createdAt: new Date('2026-01-01T10:00:00Z'),
        updatedAt: new Date('2026-01-01T10:01:00Z'),
        deletedAt: null
      }
    ] as never);
    vi.mocked(prisma.aIMessage.findMany).mockResolvedValue([
      {
        id: 'msg-1',
        conversationId: '22222222-2222-2222-2222-222222222222',
        role: 'USER',
        content: 'Hello',
        createdAt: new Date('2026-01-01T10:00:00Z')
      },
      {
        id: 'msg-2',
        conversationId: '22222222-2222-2222-2222-222222222222',
        role: 'ASSISTANT',
        content: 'Hi there',
        createdAt: new Date('2026-01-01T10:00:05Z')
      }
    ] as never);

    const response = await request(app)
      .get('/api/v1/conversations/history')
      .set('Authorization', `Bearer ${tokenFor('user-1')}`);

    expect(response.status).toBe(200);
    expect(response.body.histories).toHaveLength(1);
    expect(response.body.histories[0]).toMatchObject({
      conversationId: '22222222-2222-2222-2222-222222222222',
      clientKey: '+989120000001'
    });
    expect(response.body.histories[0].messages.map((item: { content: string }) => item.content)).toEqual(['Hello', 'Hi there']);
    expect(prisma.aIConversation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ userId: 'user-1', deletedAt: null }) })
    );
  });

  it('filters chat history by client key when provided', async () => {
    vi.mocked(prisma.aIConversation.findMany).mockResolvedValue([] as never);

    const response = await request(app)
      .get('/api/v1/conversations/history')
      .query({ clientKey: '+989120000001' })
      .set('Authorization', `Bearer ${tokenFor('user-1')}`);

    expect(response.status).toBe(200);
    expect(response.body.histories).toEqual([]);
    expect(prisma.aIConversation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ userId: 'user-1', clientKey: '+989120000001', deletedAt: null }) })
    );
  });

  it('requires authentication to read chat history', async () => {
    const response = await request(app).get('/api/v1/conversations/history');
    expect(response.status).toBe(401);
  });

  it('links legacy conversations to client keys for their owner only', async () => {
    vi.mocked(prisma.aIConversation.updateMany).mockResolvedValue({ count: 1 } as never);

    const response = await request(app)
      .post('/api/v1/conversations/history/link')
      .set('Authorization', `Bearer ${tokenFor('user-1')}`)
      .send({
        links: [{ clientKey: '+989120000001', conversationId: '22222222-2222-2222-2222-222222222222' }]
      });

    expect(response.status).toBe(200);
    expect(response.body.linked).toBe(1);
    expect(prisma.aIConversation.updateMany).toHaveBeenCalledWith({
      where: {
        id: '22222222-2222-2222-2222-222222222222',
        userId: 'user-1',
        deletedAt: null,
        clientKey: null
      },
      data: { clientKey: '+989120000001' }
    });
  });
});
