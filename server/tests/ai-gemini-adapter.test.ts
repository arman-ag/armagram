import { describe, it, expect, vi, beforeEach } from 'vitest';

const { generateContentMock, streamMock, listMock } = vi.hoisted(() => ({
  generateContentMock: vi.fn(),
  streamMock: vi.fn(),
  listMock: vi.fn()
}));

vi.mock('@google/genai', () => ({
  GoogleGenAI: vi.fn(() => ({
    models: { generateContent: generateContentMock, generateContentStream: streamMock, list: listMock }
  }))
}));

import { GeminiAdapter } from '../src/modules/ai/providers/gemini.adapter';
import { ProviderConfig } from '../src/modules/ai/providers/ai-provider.interface';

const config: ProviderConfig = {
  providerId: 'provider-1',
  type: 'GEMINI',
  apiKey: 'test-key',
  modelId: 'gemini-2.0-flash'
};

describe('Gemini adapter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the generated text for a non streaming completion', async () => {
    generateContentMock.mockResolvedValue({
      text: 'Hello from Gemini',
      candidates: [{ content: { role: 'model', parts: [{ text: 'Hello from Gemini' }] }, finishReason: 'STOP' }],
      usageMetadata: { promptTokenCount: 7, candidatesTokenCount: 4, totalTokenCount: 11 }
    });

    const adapter = new GeminiAdapter(config);
    const result = await adapter.complete({ providerId: 'provider-1', modelId: 'gemini-2.0-flash', messages: [{ role: 'user', content: 'hi' }] });

    expect(result.content).toBe('Hello from Gemini');
    expect(result.usage).toEqual({ promptTokens: 7, completionTokens: 4, totalTokens: 11 });
  });

  it('streams text deltas from the Gemini stream', async () => {    const fakeStream = async function* () {
      yield {
        candidates: [{ content: { role: 'model', parts: [{ text: 'Hel' }] }, finishReason: null }],
        usageMetadata: { promptTokenCount: 3, candidatesTokenCount: 2, totalTokenCount: 5 }
      };
      yield {
        candidates: [{ content: { role: 'model', parts: [{ text: 'lo' }] }, finishReason: 'STOP' }],
        usageMetadata: { promptTokenCount: 3, candidatesTokenCount: 2, totalTokenCount: 5 }
      };
    };
    vi.mocked(streamMock).mockResolvedValue(fakeStream());

    const adapter = new GeminiAdapter(config);
    const events: unknown[] = [];
    for await (const event of adapter.stream({ providerId: 'provider-1', modelId: 'gemini-2.0-flash', messages: [{ role: 'user', content: 'hi' }] })) {
      events.push(event);
    }

    expect(events[0]).toMatchObject({ type: 'message_start' });
    expect(events[1]).toMatchObject({ type: 'content_delta', delta: 'Hel' });
    expect(events[2]).toMatchObject({ type: 'content_delta', delta: 'lo' });
    expect(events[3]).toMatchObject({ type: 'message_complete' });
  });

  it('passes system messages to Gemini as the system instruction', async () => {
    generateContentMock.mockResolvedValue({ text: 'ok', candidates: [] });

    const adapter = new GeminiAdapter(config);
    await adapter.complete({
      providerId: 'provider-1',
      modelId: 'gemini-2.0-flash',
      messages: [
        { role: 'system', content: 'You are Shakira.' },
        { role: 'user', content: 'hi' }
      ]
    });

    const request = generateContentMock.mock.calls[0][0] as {
      contents: unknown;
      config: { systemInstruction?: string };
    };
    expect(request.config.systemInstruction).toBe('You are Shakira.');
    expect(request.contents).toEqual([{ role: 'user', parts: [{ text: 'hi' }] }]);
  });
});
