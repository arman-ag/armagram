import { describe, it, expect, vi, beforeEach } from 'vitest';

const { createMock } = vi.hoisted(() => ({ createMock: vi.fn() }));

vi.mock('openai', () => ({
  default: vi.fn(() => ({
    chat: { completions: { create: createMock } },
    models: { list: vi.fn() }
  }))
}));

import { defaultProviderRegistry } from '../src/modules/ai/providers';
import { executeAssistantStream, PreparedChatContext } from '../src/modules/ai/chat.service';
import { AIStreamEvent } from '../src/modules/ai/providers';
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

describe('AI streaming', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('accumulates streamed content deltas and emits a message complete event', async () => {
    const fakeProvider = {
      type: 'OPENAI',
      complete: vi.fn(),
      stream: async function* () {
        yield { type: 'message_start', messageId: 'msg-1', role: 'assistant' };
        yield { type: 'content_delta', delta: 'Hello' };
        yield { type: 'content_delta', delta: ' world' };
        yield { type: 'message_complete', messageId: 'msg-1', finishReason: 'stop', usage: { promptTokens: 3, completionTokens: 2, totalTokens: 5 } };
        yield { type: 'usage', usage: { promptTokens: 3, completionTokens: 2, totalTokens: 5 } };
      },
      getModels: vi.fn(),
      testConnection: vi.fn()
    };
    defaultProviderRegistry.register('OPENAI', () => fakeProvider as never);

    const ctx: PreparedChatContext = {
      userId: 'user-1',
      userMessageId: 'user-msg-1',
      conversationId: 'conv-1',
      providerId: 'provider-1',
      providerType: 'OPENAI',
      providerApiKey: 'key',
      modelId: 'gpt-4o',
      pricing: { inputPer1M: 5, outputPer1M: 15 },
      messages: [{ role: 'user', content: 'hi' }],
      maxTokens: 4096
    };

    const events: AIStreamEvent[] = [];
    for await (const event of executeAssistantStream(ctx)) {
      events.push(event);
    }

    expect(events.map((e) => e.type)).toEqual(['message_start', 'content_delta', 'content_delta', 'message_complete', 'usage']);
    expect(events[1]).toMatchObject({ type: 'content_delta', delta: 'Hello' });
    expect(events[2]).toMatchObject({ type: 'content_delta', delta: ' world' });
    expect(events[3]).toMatchObject({ type: 'message_complete', finishReason: 'stop' });
    expect(prisma.aIMessage.create).toHaveBeenCalled();
  });
});
