"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProviderRegistry = void 0;
const errors_1 = require("../../../common/errors");
class ProviderRegistry {
    factories = new Map();
    register(type, factory) {
        this.factories.set(type, factory);
    }
    resolve(config) {
        const factory = this.factories.get(config.type);
        if (!factory) {
            throw new errors_1.ApiError(503, errors_1.ErrorCode.PROVIDER_UNAVAILABLE, `No provider adapter registered for type ${config.type}`);
        }
        return factory(config);
    }
}
exports.ProviderRegistry = ProviderRegistry;
//# sourceMappingURL=registry.service.js.map