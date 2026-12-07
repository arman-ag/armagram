export type AiProviderType = 'OPENAI' | 'GEMINI' | 'OPENAI_COMPATIBLE';

export interface ProviderMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface ProviderPricing {
  inputPer1M?: number;
  outputPer1M?: number;
}

export interface ProviderModelInfo {
  modelId: string;
  displayName?: string;
  description?: string;
  contextWindow?: number;
  maxOutputTokens?: number;
  pricing?: ProviderPricing;
}

export interface ProviderConfig {
  providerId: string;
  type: AiProviderType;
  apiKey: string;
  baseUrl?: string;
  modelId: string;
  timeoutMs?: number;
  customHeaders?: Record<string, string>;
}

export interface CompletionRequest {
  providerId: string;
  modelId: string;
  messages: ProviderMessage[];
  maxTokens?: number;
  temperature?: number;
  signal?: AbortSignal;
}

export interface CompletionResult {
  content: string;
  finishReason?: string;
  usage?: TokenUsage;
}

export type AIStreamEvent =
  | { type: 'message_start'; messageId: string; role: 'assistant' }
  | { type: 'content_delta'; delta: string }
  | { type: 'message_complete'; messageId: string; finishReason?: string; usage?: TokenUsage }
  | { type: 'usage'; usage: TokenUsage }
  | { type: 'error'; error: { code: string; message: string } };

export interface AiProvider {
  readonly type: AiProviderType;
  complete(request: CompletionRequest): Promise<CompletionResult>;
  stream(request: CompletionRequest, options?: { signal?: AbortSignal }): AsyncIterable<AIStreamEvent>;
  getModels(): Promise<ProviderModelInfo[]>;
  testConnection(request: CompletionRequest): Promise<{ ok: boolean; message: string }>;
}
