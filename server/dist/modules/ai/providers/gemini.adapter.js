"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeminiAdapter = void 0;
const genai_1 = require("@google/genai");
const crypto_1 = require("crypto");
const GEMINI_DEFAULT_TIMEOUT_MS = 60_000;
const toGeminiContents = (messages) => {
    const contents = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
        role: (m.role === 'assistant' ? 'model' : 'user'),
        parts: [{ text: m.content }]
    }));
    return contents;
};
const toGeminiConfig = (request) => {
    const config = {
        maxOutputTokens: request.maxTokens
    };
    if (request.temperature !== undefined) {
        config.temperature = request.temperature;
    }
    return config;
};
class GeminiAdapter {
    config;
    type = 'GEMINI';
    constructor(config) {
        this.config = config;
    }
    getClient() {
        return new genai_1.GoogleGenAI({
            apiKey: this.config.apiKey,
            httpOptions: {
                timeout: this.config.timeoutMs ?? GEMINI_DEFAULT_TIMEOUT_MS
            }
        });
    }
    async complete(request) {
        const ai = this.getClient();
        const response = await ai.models.generateContent({
            model: request.modelId,
            contents: toGeminiContents(request.messages),
            config: toGeminiConfig(request)
        });
        const content = response.text ?? '';
        const usageMetadata = response.usageMetadata;
        const usage = usageMetadata
            ? {
                promptTokens: usageMetadata.promptTokenCount ?? 0,
                completionTokens: (usageMetadata.candidatesTokenCount ?? 0) + (usageMetadata.thoughtsTokenCount ?? 0),
                totalTokens: usageMetadata.totalTokenCount ?? 0
            }
            : undefined;
        return { content, finishReason: response.candidates?.[0]?.finishReason, usage };
    }
    async *stream(request) {
        const ai = this.getClient();
        const stream = await ai.models.generateContentStream({
            model: request.modelId,
            contents: toGeminiContents(request.messages),
            config: toGeminiConfig(request)
        });
        const messageId = `gemini-${(0, crypto_1.randomUUID)()}`;
        yield { type: 'message_start', messageId, role: 'assistant' };
        let usage;
        let finishReason;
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
    async getModels() {
        const ai = this.getClient();
        const pager = await ai.models.list();
        const models = [];
        for await (const m of pager) {
            const modelId = m.name?.replace(/^models\//, '') ?? m.displayName ?? 'unknown';
            models.push({
                modelId,
                displayName: m.displayName ?? modelId
            });
        }
        return models;
    }
    async testConnection(request) {
        const ai = this.getClient();
        try {
            const response = await ai.models.generateContent({
                model: request.modelId,
                contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
                config: { maxOutputTokens: 1 }
            });
            return { ok: true, message: `Connected to ${request.modelId}` };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            return { ok: false, message };
        }
    }
}
exports.GeminiAdapter = GeminiAdapter;
//# sourceMappingURL=gemini.adapter.js.map