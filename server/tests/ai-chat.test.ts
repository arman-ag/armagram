import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app';
import { env } from '../src/config';
import { prisma } from '../src/config/prisma';
import { prepareChat } from '../src/modules/ai/chat.service';

vi.mock('../src/config/prisma', () => ({
  prisma: {
    user: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn(), update: vi.fn() },
    refreshToken: { create: vi.fn(), findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    aIUserLimit: { create: vi.fn(), findUnique: vi.fn() },
    aIMessage: { create: vi.fn(), count: vi.fn(), findMany: vi.fn() },
    aIConversation: { create: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), update: vi.fn() },
    aIModel: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn() },
    aIProvider: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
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

  it('rejects a chat request when no AI provider is configured', async () => {
    vi.mocked(prisma.aIUserLimit.findUnique).mockResolvedValue(limits as never);
    vi.mocked(prisma.aIProvider.findFirst).mockResolvedValue(null as never);

    const response = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${authToken('user-1')}`)
      .send({ message: 'Hello there' });

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('PROVIDER_UNAVAILABLE');
  });

  it('rejects chat messages that exceed the user message limit', async () => {
    vi.mocked(prisma.aIUserLimit.findUnique).mockResolvedValue({ ...limits, maxMessageLength: 10 } as never);

    const response = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${authToken('user-1')}`)
      .send({ message: 'This message is definitely way longer than the limit' });

    expect(response.status).toBe(400);
  });

  it('rejects chat when the daily quota is exceeded', async () => {
    vi.mocked(prisma.aIUserLimit.findUnique).mockResolvedValue(limits as never);
    vi.mocked(prisma.aIProvider.findFirst).mockResolvedValue({
      id: 'provider-1',
      name: 'OpenAI',
      type: 'OPENAI',
      enabled: true,
      apiKeyEnc: 'encrypted-key'
    } as never);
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

  it('creates a conversation for a client key and reuses it on later messages', async () => {
    vi.mocked(prisma.aIUserLimit.findUnique).mockResolvedValue({ ...limits, concurrentRequests: 10 } as never);
    vi.mocked(prisma.aIUsage.aggregate).mockResolvedValue({ _sum: {} } as never);
    vi.mocked(prisma.aIProvider.findFirst).mockResolvedValue({
      id: 'provider-1',
      name: '9Router',
      type: 'OPENAI_COMPATIBLE',
      enabled: true,
      baseUrl: 'http://localhost:20128/v1',
      apiKeyEnc: 'encrypted-key'
    } as never);
    vi.mocked(prisma.aIModel.findFirst).mockResolvedValue({
      id: 'model-1',
      providerId: 'provider-1',
      modelId: 'oc/deepseek-v4.1-flash-free',
      displayName: 'DeepSeek',
      enabled: true,
      inputPricePer1M: 0,
      outputPricePer1M: 0
    } as never);
    vi.mocked(prisma.aIConversation.findFirst).mockResolvedValue(null as never);
    vi.mocked(prisma.aIConversation.create).mockResolvedValue({ id: 'conv-1' } as never);
    vi.mocked(prisma.aIMessage.count).mockResolvedValue(0 as never);
    vi.mocked(prisma.aIMessage.create).mockResolvedValue({ id: 'msg-1' } as never);
    vi.mocked(prisma.aIMessage.findMany).mockResolvedValue([] as never);

    const ctx = await prepareChat({ userId: 'user-1', clientKey: '+989120000001', message: 'Hello' });

    expect(ctx.conversationId).toBe('conv-1');
    expect(prisma.aIConversation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: 'user-1', clientKey: '+989120000001' })
    });

    vi.mocked(prisma.aIConversation.findFirst).mockResolvedValue({
      id: 'conv-1',
      userId: 'user-1',
      clientKey: '+989120000001',
      deletedAt: null
    } as never);

    const reused = await prepareChat({ userId: 'user-1', clientKey: '+989120000001', message: 'Again' });

    expect(reused.conversationId).toBe('conv-1');
    expect(prisma.aIConversation.create).toHaveBeenCalledTimes(1);
  });

  it('prepends the selected character persona as a system message', async () => {
    vi.mocked(prisma.aIUserLimit.findUnique).mockResolvedValue({ ...limits, concurrentRequests: 10 } as never);
    vi.mocked(prisma.aIUsage.aggregate).mockResolvedValue({ _sum: {} } as never);
    vi.mocked(prisma.aIProvider.findFirst).mockResolvedValue({
      id: 'provider-1',
      name: '9Router',
      type: 'OPENAI_COMPATIBLE',
      enabled: true,
      baseUrl: 'http://localhost:20128/v1',
      apiKeyEnc: 'encrypted-key'
    } as never);
    vi.mocked(prisma.aIModel.findFirst).mockResolvedValue({
      id: 'model-1',
      providerId: 'provider-1',
      modelId: 'oc/deepseek-v4.1-flash-free',
      displayName: 'DeepSeek',
      enabled: true,
      inputPricePer1M: 0,
      outputPricePer1M: 0
    } as never);
    vi.mocked(prisma.aIConversation.findFirst).mockResolvedValue(null as never);
    vi.mocked(prisma.aIConversation.create).mockResolvedValue({ id: 'conv-1' } as never);
    vi.mocked(prisma.aIMessage.count).mockResolvedValue(0 as never);
    vi.mocked(prisma.aIMessage.create).mockResolvedValue({ id: 'msg-1' } as never);
    vi.mocked(prisma.aIMessage.findMany).mockResolvedValue([] as never);

    const ctx = await prepareChat({
      userId: 'user-1',
      clientKey: '+5432789512',
      message: 'سلام، تو کی هستی؟',
      character: { name: 'Shakira', username: '87_shakira', bio: 'singer & dancer.in relationship 💃' }
    });

    expect(ctx.messages[0].role).toBe('system');
    expect(ctx.messages[0].content).toContain('Shakira');
    expect(ctx.messages[0].content).toContain('@87_shakira');
    expect(ctx.messages[0].content).toContain('singer & dancer');
    expect(ctx.messages[0].content).toContain('Never complain about an incomplete prompt');
    expect(ctx.messages[ctx.messages.length - 1]).toEqual({ role: 'user', content: 'سلام، تو کی هستی؟' });
  });
});
