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

describe('Admin module authorization', () => {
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

  it('rejects unauthenticated access to admin endpoints with 401', async () => {
    const response = await request(app).get('/api/v1/admin/users');
    expect(response.status).toBe(401);
  });

  it('rejects non-admin users with 403', async () => {
    const response = await request(app).get('/api/v1/admin/users').set('Authorization', `Bearer ${tokenFor('user-1')}`);
    expect(response.status).toBe(403);
  });

  it('allows an admin to list users', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 'admin-1',
      email: 'admin@test.com',
      name: 'Admin',
      role: 'ADMIN',
      createdAt: new Date(),
      updatedAt: new Date()
    } as never);
    vi.mocked(prisma.user.findMany).mockResolvedValue([] as never);
    const response = await request(app).get('/api/v1/admin/users').set('Authorization', `Bearer ${tokenFor('admin-1', 'ADMIN')}`);
    expect(response.status).toBe(200);
  });
});
