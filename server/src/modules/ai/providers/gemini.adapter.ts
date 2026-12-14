import { GoogleGenAI, GenerateContentConfig } from '@google/genai';
import { randomUUID } from 'crypto';
import {
  AiProvider,
  AIStreamEvent,
  CompletionRequest,
  CompletionResult,
  ProviderConfig,
  ProviderMessage,
  ProviderModelInfo,
  TokenUsage
} from './ai-provider.interface';
import { AiProviderType } from './ai-provider.interface';

const GEMINI_DEFAULT_TIMEOUT_MS = 60_000;

const toGeminiContents = (messages: ProviderMessage[]) => {
  const contents = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: (m.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
      parts: [{ text: m.content }]
    }));
  return contents;
};

const toGeminiConfig = (request: CompletionRequest): GenerateContentConfig => {
  const config: GenerateContentConfig = {
    maxOutputTokens: request.maxTokens
  };
  if (request.temperature !== undefined) {
    config.temperature = request.temperature;
  }
  const systemInstruction = request.messages
    .filter((message) => message.role === 'system')
    .map((message) => message.content.trim())
    .filter(Boolean)
    .join('\n\n');
  if (systemInstruction) {
    config.systemInstruction = systemInstruction;
  }
  return config;
};

export class GeminiAdapter implements AiProvider {
  readonly type: AiProviderType = 'GEMINI';

  constructor(private readonly config: ProviderConfig) {}

  private getClient() {
    return new GoogleGenAI({
      apiKey: this.config.apiKey,
      httpOptions: {
        timeout: this.config.timeoutMs ?? GEMINI_DEFAULT_TIMEOUT_MS
      }
    });
  }

  async complete(request: CompletionRequest): Promise<CompletionResult> {
    const ai = this.getClient();
    const response = await ai.models.generateContent({
      model: request.modelId,
      contents: toGeminiContents(request.messages),
      config: toGeminiConfig(request)
    });
    const content = response.text ?? '';
    const usageMetadata = response.usageMetadata;
    const usage: TokenUsage | undefined = usageMetadata
      ? {
          promptTokens: usageMetadata.promptTokenCount ?? 0,
          completionTokens: (usageMetadata.candidatesTokenCount ?? 0) + (usageMetadata.thoughtsTokenCount ?? 0),
          totalTokens: usageMetadata.totalTokenCount ?? 0
        }
      : undefined;
    return { content, finishReason: response.candidates?.[0]?.finishReason, usage };
  }

  async *stream(request: CompletionRequest): AsyncIterable<AIStreamEvent> {
    const ai = this.getClient();
    const stream = await ai.models.generateContentStream({
      model: request.modelId,
      contents: toGeminiContents(request.messages),
      config: toGeminiConfig(request)
    });
    const messageId = `gemini-${randomUUID()}`;
    yield { type: 'message_start', messageId, role: 'assistant' };
    let usage: TokenUsage | undefined;
    let finishReason: string | undefined;
    for await (const chunk of stream) {
      const text = chunk.candidates?.[0]?.content?.parts
        ?.map((p) => (typeof p === 'string' ? p : p.text ?? ''))
        .join('')
        ?.trim();
      if (text) {
        yield { type: 'content_delta', delta: text };
      }
      const usageMetadata = chunk.usageMetadata;
      if (usageMetadata) {
        usage = {
          promptTokens: usageMetadata.promptTokenCount ?? 0,
          completionTokens: (usageMetadata.candidatesTokenCount ?? 0) + (usageMetadata.thoughtsTokenCount ?? 0),
          totalTokens: usageMetadata.totalTokenCount ?? 0
        };
      }
      const reason = chunk.candidates?.[0]?.finishReason;
      if (reason) {
        finishReason = reason;
      }
    }
    yield { type: 'message_complete', messageId, finishReason, usage };
    if (usage) {
      yield { type: 'usage', usage };
    }
  }

  async getModels(): Promise<ProviderModelInfo[]> {
    const ai = this.getClient();
    const pager = await ai.models.list();
    const models: ProviderModelInfo[] = [];
    for await (const m of pager) {
      const modelId = m.name?.replace(/^models\//, '') ?? m.displayName ?? 'unknown';
      models.push({
        modelId,
        displayName: m.displayName ?? modelId
      });
    }
    return models;
  }

  async testConnection(request: CompletionRequest): Promise<{ ok: boolean; message: string }> {
    const ai = this.getClient();
    try {
      const response = await ai.models.generateContent({
        model: request.modelId,
        contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
        config: { maxOutputTokens: 1 }
      });
      return { ok: true, message: `Connected to ${request.modelId}` };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return { ok: false, message };
    }
  }
}
