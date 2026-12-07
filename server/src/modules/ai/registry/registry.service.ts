import { ApiError, ErrorCode } from '../../../common/errors';
import { AiProvider, AiProviderType, ProviderConfig } from '../providers/ai-provider.interface';

export class ProviderRegistry {
  private readonly factories = new Map<AiProviderType, (config: ProviderConfig) => AiProvider>();

  register(type: AiProviderType, factory: (config: ProviderConfig) => AiProvider): void {
    this.factories.set(type, factory);
  }

  resolve(config: ProviderConfig): AiProvider {
    const factory = this.factories.get(config.type);
    if (!factory) {
      throw new ApiError(503, ErrorCode.PROVIDER_UNAVAILABLE, `No provider adapter registered for type ${config.type}`);
    }
    return factory(config);
  }
}
