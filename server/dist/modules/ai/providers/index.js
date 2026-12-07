"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultProviderRegistry = exports.ProviderRegistry = exports.GeminiAdapter = exports.OpenAICompatibleAdapter = exports.OpenAIAdapter = void 0;
const openai_adapter_1 = require("./openai.adapter");
Object.defineProperty(exports, "OpenAIAdapter", { enumerable: true, get: function () { return openai_adapter_1.OpenAIAdapter; } });
Object.defineProperty(exports, "OpenAICompatibleAdapter", { enumerable: true, get: function () { return openai_adapter_1.OpenAICompatibleAdapter; } });
const gemini_adapter_1 = require("./gemini.adapter");
Object.defineProperty(exports, "GeminiAdapter", { enumerable: true, get: function () { return gemini_adapter_1.GeminiAdapter; } });
const registry_service_1 = require("../registry/registry.service");
Object.defineProperty(exports, "ProviderRegistry", { enumerable: true, get: function () { return registry_service_1.ProviderRegistry; } });
exports.defaultProviderRegistry = new registry_service_1.ProviderRegistry();
exports.defaultProviderRegistry.register('OPENAI', (config) => new openai_adapter_1.OpenAIAdapter(config));
exports.defaultProviderRegistry.register('OPENAI_COMPATIBLE', (config) => new openai_adapter_1.OpenAICompatibleAdapter(config));
exports.defaultProviderRegistry.register('GEMINI', (config) => new gemini_adapter_1.GeminiAdapter(config));
//# sourceMappingURL=index.js.map