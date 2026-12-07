"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenAICompatibleAdapter = exports.OpenAIAdapter = exports.OpenAiBasedAdapter = exports.DEFAULT_PROVIDER_TIMEOUT_MS = void 0;
const openai_1 = __importDefault(require("openai"));
const crypto_1 = require("crypto");
exports.DEFAULT_PROVIDER_TIMEOUT_MS = 60_000;
const toMessages = (messages) => messages.map((m) => ({ role: m.role, content: m.content }));
class OpenAiBasedAdapter {
    providerType;
    providerConfig;
    constructor(providerType, providerConfig) {
        this.providerType = providerType;
        this.providerConfig = providerConfig;
    }
    get type() {
        return this.providerType;
    }
    get config() {
        return this.providerConfig;
    }
    createClient() {
        const client = new openai_1.default({
            baseURL: this.config.baseUrl,
            apiKey: this.config.apiKey,
            timeout: this.config.timeoutMs ?? exports.DEFAULT_PROVIDER_TIMEOUT_MS,
            maxRetries: 0,
            defaultHeaders: this.config.customHeaders
        });
        return client;
    }
    async complete(request) {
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
        const usage = response.usage
            ? {
                promptTokens: response.usage.prompt_tokens ?? 0,
                completionTokens: response.usage.completion_tokens ?? 0,
                totalTokens: (response.usage.prompt_tokens ?? 0) + (response.usage.completion_tokens ?? 0)
            }
            : undefined;
        return { content, finishReason: choice?.finish_reason ?? undefined, usage };
    }
    async *stream(request) {
        const client = this.createClient();
        const stream = await client.chat.completions.create({
            model: request.modelId,
            messages: toMessages(request.messages),
            stream: true,
            max_tokens: request.maxTokens,
            temperature: request.temperature,
            ...(request.signal ? { signal: request.signal } : {})
        });
        const messageId = `chatcmpl-${(0, crypto_1.randomUUID)()}`;
        yield { type: 'message_start', messageId, role: 'assistant' };
        let usage;
        let finishReason;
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
    async getModels() {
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
    async testConnection(request) {
        const client = this.createClient();
        try {
            const response = await client.chat.completions.create({
                model: request.modelId,
                messages: toMessages(request.messages).slice(0, 1),
                max_tokens: 1,
                stream: false
            });
            return { ok: true, message: `Connected to ${request.modelId}` };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            return { ok: false, message };
        }
    }
}
exports.OpenAiBasedAdapter = OpenAiBasedAdapter;
class OpenAIAdapter extends OpenAiBasedAdapter {
    constructor(config) {
        super('OPENAI', config);
    }
}
exports.OpenAIAdapter = OpenAIAdapter;
class OpenAICompatibleAdapter extends OpenAiBasedAdapter {
    constructor(config) {
        super('OPENAI_COMPATIBLE', config);
    }
}
exports.OpenAICompatibleAdapter = OpenAICompatibleAdapter;
//# sourceMappingURL=openai.adapter.js.map