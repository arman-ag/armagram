import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../src/config/prisma', () => ({
  prisma: {
    aIProvider: { findUnique: vi.fn() },
    aIModel: { findFirst: vi.fn() },
    adminAuditLog: { create: vi.fn() }
  }
}));

const { resolveMock } = vi.hoisted(() => ({ resolveMock: vi.fn() }));

vi.mock('../src/modules/ai/providers', () => ({
  defaultProviderRegistry: { resolve: resolveMock },
  AiProviderType: { OPENAI: 'OPENAI', GEMINI: 'GEMINI', OPENAI_COMPATIBLE: 'OPENAI_COMPATIBLE' },
  AiProvider: {},
  AIStreamEvent: {},
  CompletionRequest: {},
  CompletionResult: {},
  ProviderConfig: {},
  ProviderMessage: {},
  ProviderModelInfo: {},
  TokenUsage: {},
  ProviderPricing: {},
  OpenAIAdapter: class {},
  OpenAICompatibleAdapter: class {},
  GeminiAdapter: class {},
  ProviderRegistry: class {}
}));

vi.mock('../src/common/utils/crypto', () => ({
  encryptSecret: vi.fn(),
  decryptSecret: vi.fn(() => 'decrypted-api-key'),
  sha256: vi.fn(() => 'token-hash'),
  randomToken: vi.fn(() => 'token')
}));

import { prisma } from '../src/config/prisma';
import { testProviderConnection } from '../src/modules/admin/admin.service';

describe('Admin provider connectivity test', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resolveMock.mockReset();
    resolveMock.mockReturnValue({
      testConnection: vi.fn().mockResolvedValue({ ok: true, message: 'Connected' })
    });
    vi.mocked(prisma.aIProvider.findUnique).mockResolvedValue({
      id: 'provider-1',
      name: 'OpenAI',
      type: 'OPENAI',
      baseUrl: 'https://api.openai.com/v1',
      apiKeyEnc: 'encrypted-api-key-value',
      enabled: true,
      createdAt: new Date(),
      updatedAt: new Date()
    } as never);
    vi.mocked(prisma.aIModel.findFirst).mockResolvedValue(null as never);
  });

  it('passes the decrypted API key (not the encrypted value) to the provider adapter', async () => {
    const result = await testProviderConnection('provider-1');

    expect(result.ok).toBe(true);
    expect(resolveMock).toHaveBeenCalledTimes(1);
    expect(resolveMock).toHaveBeenCalledWith(
      expect.objectContaining({ apiKey: 'decrypted-api-key' })
    );
  });
});
