import { describe, it, expect } from 'vitest';
import { ProviderRegistry } from '../src/modules/ai/registry/registry.service';
import { AiProvider, AiProviderType, ProviderConfig } from '../src/modules/ai/providers/ai-provider.interface';

describe('AI provider registry', () => {
  it('resolves an adapter instance by provider type', () => {
    const registry = new ProviderRegistry();
    const fakeProvider: AiProvider = {
      type: 'OPENAI',
      complete: async () => ({ content: 'ok' }),
      stream: async function* () {
        yield { type: 'message_complete', messageId: 'm', role: 'assistant' };
      },
      getModels: async () => [],
      testConnection: async () => ({ ok: true, message: 'ok' })
    };
    registry.register('OPENAI', () => fakeProvider);
    const resolved = registry.resolve({ providerId: 'provider-1', type: 'OPENAI', apiKey: 'key', modelId: 'model-1' });
    expect(resolved).toBe(fakeProvider);
  });

  it('throws a provider error for an unsupported provider type', () => {
    const registry = new ProviderRegistry();
    expect(() =>
      registry.resolve({ providerId: 'provider-1', type: 'GEMINI' as AiProviderType, apiKey: 'key', modelId: 'model-1' })
    ).toThrowError(/No provider adapter registered/);
  });
});
