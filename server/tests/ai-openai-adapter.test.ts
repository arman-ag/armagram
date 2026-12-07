import { describe, it, expect, vi, beforeEach } from 'vitest';

const { createMock, listMock } = vi.hoisted(() => ({
  createMock: vi.fn(),
  listMock: vi.fn()
}));

vi.mock('openai', () => ({
  default: vi.fn(() => ({
    chat: { completions: { create: createMock } },
    models: { list: listMock }
  }))
}));

import OpenAI from 'openai';
import { OpenAIAdapter } from '../src/modules/ai/providers/openai.adapter';
import { ProviderConfig } from '../src/modules/ai/providers/ai-provider.interface';

const config: ProviderConfig = {
  providerId: 'provider-1',
  type: 'OPENAI',
  apiKey: 'test-key',
  modelId: 'gpt-4o'
};

describe('OpenAI adapter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the accumulated assistant content for a non streaming completion', async () => {
    createMock.mockResolvedValue({
      choices: [{ message: { content: 'Hello from OpenAI' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 }
    });

    const adapter = new OpenAIAdapter(config);
    const result = await adapter.complete({ providerId: 'provider-1', modelId: 'gpt-4o', messages: [{ role: 'user', content: 'hi' }] });

    expect(result.content).toBe('Hello from OpenAI');
    expect(result.usage).toEqual({ promptTokens: 10, completionTokens: 5, totalTokens: 15 });
  });

  it('streams content deltas and finishes with a message complete event', async () => {
    const fakeStream = async function* () {
      yield { choices: [{ delta: { content: 'Hel' }, finish_reason: null }] };
      yield { choices: [{ delta: { content: 'lo' }, finish_reason: 'stop' }], usage: { prompt_tokens: 3, completion_tokens: 2, totalTokens: 5 } };
    };
    vi.mocked(OpenAI).mockImplementation(() => ({ chat: { completions: { create: createMock } }, models: { list: listMock } }) as never);
    createMock.mockReturnValue(fakeStream());

    const adapter = new OpenAIAdapter(config);
    const events: unknown[] = [];
    for await (const event of adapter.stream({ providerId: 'provider-1', modelId: 'gpt-4o', messages: [{ role: 'user', content: 'hi' }] })) {
      events.push(event);
    }

    expect(events[0]).toMatchObject({ type: 'message_start' });
    expect(events[1]).toMatchObject({ type: 'content_delta', delta: 'Hel' });
    expect(events[2]).toMatchObject({ type: 'content_delta', delta: 'lo' });
    expect(events[3]).toMatchObject({ type: 'message_complete' });
  });
});
