import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app';
import { env } from '../src/config';
import { prisma } from '../src/config/prisma';

vi.mock('../src/config/prisma', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn()
    },
    refreshToken: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn()
    },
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

const mockedUserFindUnique = vi.mocked(prisma.user.findUnique);
const mockedUserCreate = vi.mocked(prisma.user.create);
const mockedRefreshTokenCreate = vi.mocked(prisma.refreshToken.create);

const hashPassword = async (password: string) => argon2.hash(password, { type: argon2.argon2id, time: 2, memoryCost: 19456, parallelism: 1 });

describe('Auth module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registers a new user and returns tokens', async () => {
    const createdUser = {
      id: 'user-1',
      email: 'armagaram@test.com',
      name: 'Arm',
      passwordHash: 'hash',
      role: 'USER',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    mockedUserFindUnique.mockResolvedValueOnce(null as never);
    mockedUserCreate.mockResolvedValue(createdUser as never);
    vi.mocked(prisma.aIUserLimit.create).mockResolvedValue({} as never);
    mockedRefreshTokenCreate.mockResolvedValue({} as never);
    vi.mocked(prisma.user.findUnique).mockResolvedValue(createdUser as never);

    const response = await request(app).post('/api/v1/auth/register').send({
      email: 'Armagaram@test.com',
      password: 'password123',
      name: 'Arm'
    });

    expect(response.status).toBe(201);
    expect(response.body.accessToken).toBeDefined();
    expect(response.body.refreshToken).toBeDefined();
    expect(mockedUserCreate).toHaveBeenCalled();
  });

  it('rejects a duplicate email with 409', async () => {
    mockedUserFindUnique.mockResolvedValue({ id: 'user-1', email: 'taken@test.com' } as never);

    const response = await request(app).post('/api/v1/auth/register').send({
      email: 'taken@test.com',
      password: 'password123'
    });

    expect(response.status).toBe(409);
  });

  it('rejects invalid registration payloads with 400', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({ email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(400);
  });

  it('logs in an existing user and returns tokens', async () => {
    const passwordHash = await hashPassword('password123');
    mockedUserFindUnique.mockResolvedValue({
      id: 'user-1',
      email: 'armagaram@test.com',
      name: 'Arm',
      passwordHash,
      role: 'USER',
      createdAt: new Date(),
      updatedAt: new Date()
    } as never);
    mockedRefreshTokenCreate.mockResolvedValue({} as never);

    const response = await request(app).post('/api/v1/auth/login').send({ email: 'armagaram@test.com', password: 'password123' });

    expect(response.status).toBe(200);
    expect(response.body.accessToken).toBeDefined();
    expect(response.body.refreshToken).toBeDefined();
  });

  it('rejects a wrong password with 401', async () => {
    const passwordHash = await hashPassword('password123');
    mockedUserFindUnique.mockResolvedValue({
      id: 'user-1',
      email: 'armagaram@test.com',
      name: 'Arm',
      passwordHash,
      role: 'USER',
      createdAt: new Date(),
      updatedAt: new Date()
    } as never);

    const response = await request(app).post('/api/v1/auth/login').send({ email: 'armagaram@test.com', password: 'wrong-password' });

    expect(response.status).toBe(401);
  });

  it('refreshes a token and rotates the refresh token', async () => {
    mockedUserFindUnique.mockResolvedValue({ id: 'user-1', email: 'armagaram@test.com', name: 'Arm', role: 'USER', createdAt: new Date(), updatedAt: new Date() } as never);
    mockedRefreshTokenCreate.mockResolvedValue({} as never);
    vi.mocked(prisma.refreshToken.findUnique).mockResolvedValue({
      id: 'token-1',
      userId: 'user-1',
      tokenHash: 'hash',
      expiresAt: new Date(Date.now() + 1000 * 60 * 60),
      revokedAt: null,
      createdAt: new Date(),
      updatedAt: new Date()
    } as never);
    vi.mocked(prisma.refreshToken.update).mockResolvedValue({} as never);

    const response = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: 'some-refresh-token' });

    expect(response.status).toBe(200);
    expect(response.body.accessToken).toBeDefined();
  });

  it('logs out and revokes the refresh token', async () => {
    vi.mocked(prisma.refreshToken.updateMany).mockResolvedValue({ count: 1 } as never);

    const token = jwt.sign({ sub: 'user-1', email: 'armagaram@test.com', role: 'USER' }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
    const response = await request(app).post('/api/v1/auth/logout').set('Authorization', `Bearer ${token}`).send({ refreshToken: 'some-refresh-token' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });
});
