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

vi.mock('../src/common/utils/crypto', () => ({
  encryptSecret: vi.fn(),
  decryptSecret: vi.fn(() => 'provider-api-key'),
  sha256: vi.fn(() => 'token-hash'),
  randomToken: vi.fn(() => 'token')
}));

const app = createApp();
const authToken = (userId: string, role: 'USER' | 'ADMIN' = 'USER') =>
  jwt.sign({ sub: userId, email: 'user@test.com', role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });

const limits = {
  id: 'limit-1',
  userId: 'user-1',
  dailyTokenLimit: 10,
  monthlyTokenLimit: 100,
  maxMessageLength: 4000,
  maxHistorySize: 20,
  maxOutputTokens: 4096,
  concurrentRequests: 3,
  updatedAt: new Date()
};

describe('AI chat module', () => {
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

  it('rejects a chat request when no model is available', async () => {
    vi.mocked(prisma.aIUserLimit.findUnique).mockResolvedValue(limits as never);
    vi.mocked(prisma.aIModel.findFirst).mockResolvedValue(null as never);

    const response = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${authToken('user-1')}`)
      .send({ message: 'Hello there' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects chat messages that exceed the user message limit', async () => {
    vi.mocked(prisma.aIUserLimit.findUnique).mockResolvedValue({ ...limits, maxMessageLength: 10 } as never);
    vi.mocked(prisma.aIModel.findFirst).mockResolvedValue({
      id: 'model-1',
      providerId: 'provider-1',
      modelId: 'gpt-4o',
      displayName: 'GPT-4o',
      enabled: true,
      visibility: 'PUBLIC',
      provider: { id: 'provider-1', name: 'OpenAI', type: 'OPENAI', enabled: true },
      inputPricePer1M: 5,
      outputPricePer1M: 15
    } as never);

    const response = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${authToken('user-1')}`)
      .send({ message: 'This message is definitely way longer than the limit' });

    expect(response.status).toBe(400);
  });

  it('rejects chat when the daily quota is exceeded', async () => {
    vi.mocked(prisma.aIUserLimit.findUnique).mockResolvedValue(limits as never);
    vi.mocked(prisma.aIModel.findFirst).mockResolvedValue({
      id: 'model-1',
      providerId: 'provider-1',
      modelId: 'gpt-4o',
      displayName: 'GPT-4o',
      enabled: true,
      visibility: 'PUBLIC',
      provider: { id: 'provider-1', name: 'OpenAI', type: 'OPENAI', enabled: true, apiKeyEnc: 'encrypted-key' },
      inputPricePer1M: 5,
      outputPricePer1M: 15
    } as never);
    vi.mocked(prisma.aIUsage.aggregate).mockResolvedValue({ _sum: { totalTokens: 999, promptTokens: 5, completionTokens: 2, cost: 0.01 } } as never);

    const response = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${authToken('user-1')}`)
      .send({ message: 'Hello' });

    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('QUOTA_EXCEEDED');
  });
});
