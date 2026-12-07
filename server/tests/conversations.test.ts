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
    aIConversation: { create: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), update: vi.fn() },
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
});
