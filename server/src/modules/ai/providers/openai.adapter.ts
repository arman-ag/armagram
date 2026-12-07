import OpenAI from 'openai';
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

export const DEFAULT_PROVIDER_TIMEOUT_MS = 60_000;

const toMessages = (messages: ProviderMessage[]) => messages.map((m) => ({ role: m.role, content: m.content }));

export class OpenAiBasedAdapter implements AiProvider {
  protected readonly providerType: AiProviderType;
  protected readonly providerConfig: ProviderConfig;

  constructor(providerType: AiProviderType, providerConfig: ProviderConfig) {
    this.providerType = providerType;
    this.providerConfig = providerConfig;
  }

  get type(): AiProviderType {
    return this.providerType;
  }

  protected get config(): ProviderConfig {
    return this.providerConfig;
  }

  protected createClient(): OpenAI {
    const client = new OpenAI({
      baseURL: this.config.baseUrl,
      apiKey: this.config.apiKey,
      timeout: this.config.timeoutMs ?? DEFAULT_PROVIDER_TIMEOUT_MS,
      maxRetries: 0,
      defaultHeaders: this.config.customHeaders
    });
    return client;
  }

  async complete(request: CompletionRequest): Promise<CompletionResult> {
    const client = this.createClient();
    const response = await client.chat.completions.create({
      model: request.modelId,
      messages: toMessages(request.messages),
      stream: false,
      max_tokens: request.maxTokens,
      temperature: request.temperature
    });
    const choice = response.choices?.[0];
    const content = choice?.message?.content ?? '';
    const usage: TokenUsage | undefined = response.usage
      ? {
          promptTokens: response.usage.prompt_tokens ?? 0,
          completionTokens: response.usage.completion_tokens ?? 0,
          totalTokens: (response.usage.prompt_tokens ?? 0) + (response.usage.completion_tokens ?? 0)
        }
      : undefined;
    return { content, finishReason: choice?.finish_reason ?? undefined, usage };
  }

  async *stream(request: CompletionRequest): AsyncIterable<AIStreamEvent> {
    const client = this.createClient();
    const stream = await client.chat.completions.create({
      model: request.modelId,
      messages: toMessages(request.messages),
      stream: true,
      max_tokens: request.maxTokens,
      temperature: request.temperature,
      ...(request.signal ? { signal: request.signal } : {})
    });
    const messageId = `chatcmpl-${randomUUID()}`;
    yield { type: 'message_start', messageId, role: 'assistant' };
    let usage: TokenUsage | undefined;
    let finishReason: string | undefined;
    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) {
        yield { type: 'content_delta', delta };
      }
      const chunkUsage = chunk.usage;
      if (chunkUsage) {
        usage = {
          promptTokens: chunkUsage.prompt_tokens ?? 0,
          completionTokens: chunkUsage.completion_tokens ?? 0,
          totalTokens: (chunkUsage.prompt_tokens ?? 0) + (chunkUsage.completion_tokens ?? 0)
        };
      }
      const reason = chunk.choices?.[0]?.finish_reason;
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
    const client = this.createClient();
    const page = await client.models.list();
    const models = page.data ?? [];
    return models.map((m) => ({
      modelId: m.id,
      displayName: m.id,
      contextWindow: undefined,
      maxOutputTokens: undefined,
      pricing: undefined
    }));
  }

  async testConnection(request: CompletionRequest): Promise<{ ok: boolean; message: string }> {
    const client = this.createClient();
    try {
      const response = await client.chat.completions.create({
        model: request.modelId,
        messages: toMessages(request.messages).slice(0, 1),
        max_tokens: 1,
        stream: false
      });
      return { ok: true, message: `Connected to ${request.modelId}` };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return { ok: false, message };
    }
  }
}

export class OpenAIAdapter extends OpenAiBasedAdapter {
  constructor(config: ProviderConfig) {
    super('OPENAI', config);
  }
}

export class OpenAICompatibleAdapter extends OpenAiBasedAdapter {
  constructor(config: ProviderConfig) {
    super('OPENAI_COMPATIBLE', config);
  }
}
