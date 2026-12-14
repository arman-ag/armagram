/**
 * Seeds the backend AI provider/model required to route chat through 9Router.
 *
 * Usage (from the server directory):
 *   $env:NINE_ROUTER_API_KEY="sk-..."   # PowerShell
 *   npx tsx scripts/seed-9router.ts
 *
 * Optional overrides:
 *   NINE_ROUTER_BASE_URL (default: http://localhost:20128/v1)
 *
 * The seeded model ID always matches AI_MODEL from .env, because the chat
 * service resolves the configured model by ID at request time.
 */
import 'dotenv/config';
import { prisma } from '../src/config/prisma';
import { encryptSecret } from '../src/common/utils/crypto';
import { env } from '../src/config';

const baseUrl = process.env.NINE_ROUTER_BASE_URL ?? 'http://localhost:20128/v1';
const apiKey = process.env.NINE_ROUTER_API_KEY;
const modelId = env.AI_MODEL;

const main = async () => {
  if (!apiKey) {
    console.error('Missing NINE_ROUTER_API_KEY environment variable.');
    process.exit(1);
  }

  if (env.AI_PROVIDER !== 'OPENAI_COMPATIBLE') {
    console.warn(
      `AI_PROVIDER is "${env.AI_PROVIDER}" but 9Router is an OpenAI-compatible provider. ` +
        'Set AI_PROVIDER=OPENAI_COMPATIBLE in .env.'
    );
  }

  const existingProvider = await prisma.aIProvider.findFirst({ where: { name: '9Router' } });
  const provider = existingProvider
    ? await prisma.aIProvider.update({
        where: { id: existingProvider.id },
        data: {
          type: 'OPENAI_COMPATIBLE',
          baseUrl,
          apiKeyEnc: encryptSecret(apiKey),
          enabled: true
        }
      })
    : await prisma.aIProvider.create({
        data: {
          name: '9Router',
          type: 'OPENAI_COMPATIBLE',
          baseUrl,
          apiKeyEnc: encryptSecret(apiKey),
          enabled: true
        }
      });

  const existingModel = await prisma.aIModel.findFirst({ where: { providerId: provider.id, modelId } });
  const model = existingModel
    ? await prisma.aIModel.update({
        where: { id: existingModel.id },
        data: { enabled: true, streaming: true, visibility: 'PUBLIC' }
      })
    : await prisma.aIModel.create({
        data: {
          providerId: provider.id,
          modelId,
          displayName: '9Router - DeepSeek V4.1 Flash',
          description: 'Default backend-controlled chat model routed through 9Router',
          inputPricePer1M: 0,
          outputPricePer1M: 0,
          enabled: true,
          streaming: true,
          visibility: 'PUBLIC',
          capabilities: ['chat']
        }
      });

  console.log(
    JSON.stringify(
      {
        provider: { id: provider.id, type: provider.type, baseUrl: provider.baseUrl, enabled: provider.enabled },
        model: { id: model.id, modelId: model.modelId, enabled: model.enabled, streaming: model.streaming },
        aiProviderEnv: env.AI_PROVIDER,
        aiModelEnv: env.AI_MODEL
      },
      null,
      2
    )
  );

  await prisma.$disconnect();
};

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
