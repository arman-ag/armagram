import { AiProvider, AiProviderType, ProviderConfig, ProviderMessage, ProviderModelInfo, TokenUsage, ProviderPricing, CompletionRequest, CompletionResult, AIStreamEvent } from './ai-provider.interface';
import { OpenAIAdapter, OpenAICompatibleAdapter } from './openai.adapter';
import { GeminiAdapter } from './gemini.adapter';
import { ProviderRegistry } from '../registry/registry.service';

export { AiProvider, AiProviderType, ProviderConfig, ProviderMessage, ProviderModelInfo, TokenUsage, ProviderPricing, CompletionRequest, CompletionResult, AIStreamEvent };
export { OpenAIAdapter, OpenAICompatibleAdapter };
export { GeminiAdapter };
export { ProviderRegistry };

export const defaultProviderRegistry = new ProviderRegistry();

defaultProviderRegistry.register('OPENAI', (config: ProviderConfig) => new OpenAIAdapter(config));
defaultProviderRegistry.register('OPENAI_COMPATIBLE', (config: ProviderConfig) => new OpenAICompatibleAdapter(config));
defaultProviderRegistry.register('GEMINI', (config: ProviderConfig) => new GeminiAdapter(config));
