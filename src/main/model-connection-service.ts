import type { OpenAiCompatibleFetch } from '../lib/analysis/provider.js';
import type { AppSettings } from '../lib/domain/config.js';
import type {
  ActivityWatchModelConnectionTestInput,
  ActivityWatchModelConnectionTestResult,
} from '../shared/settings.js';
import type { KeychainModelApiKeyReader } from './keychain-model-api-key.js';

interface ProviderModelsResponse {
  data?: Array<{
    id?: string;
  }>;
}

export interface ActivityWatchModelConnectionTestService {
  testConnection(
    input: ActivityWatchModelConnectionTestInput,
  ): Promise<ActivityWatchModelConnectionTestResult>;
}

export interface ActivityWatchModelConnectionTestServiceDependencies {
  fetch?: OpenAiCompatibleFetch;
  modelApiKeyReader: Pick<KeychainModelApiKeyReader, 'read'>;
}

export function createActivityWatchModelConnectionTestService(
  dependencies: ActivityWatchModelConnectionTestServiceDependencies,
): ActivityWatchModelConnectionTestService {
  const fetchImpl = dependencies.fetch ?? globalThis.fetch;

  return {
    async testConnection(input) {
      const missingSettings = getMissingModelSettings(input.settings);

      if (missingSettings.length > 0) {
        return {
          status: 'failed',
          reason: 'missing-model-config',
          message: 'Model provider settings are incomplete.',
          details: `Missing settings: ${missingSettings.join(', ')}`,
        };
      }

      const apiKey = await resolveModelApiKey(
        input.modelApiKey,
        dependencies.modelApiKeyReader,
      );

      if (apiKey === null) {
        return {
          status: 'failed',
          reason: 'missing-api-key',
          message: 'Model API key is required before testing the connection.',
        };
      }

      const checkedModels = getCheckedModels(input.settings);

      try {
        const response = await fetchImpl(
          `${trimTrailingSlash(input.settings.modelBaseUrl)}/models`,
          {
            method: 'GET',
            headers: {
              authorization: `Bearer ${apiKey}`,
            },
          },
        );

        if (!response.ok) {
          return {
            status: 'failed',
            reason: 'provider-request-failed',
            message: 'Model provider request failed.',
            details: `Provider returned status ${response.status}.`,
          };
        }

        const payload = (await response.json()) as ProviderModelsResponse;
        const availableModels = new Set(
          (payload.data ?? [])
            .flatMap((entry) => (typeof entry.id === 'string' ? [entry.id] : [])),
        );
        const missingModels = checkedModels.filter(
          (model) => !availableModels.has(model),
        );

        if (missingModels.length > 0) {
          return {
            status: 'failed',
            reason: 'model-not-found',
            message:
              'The provider did not report all configured models for this connection.',
            details: `Missing models: ${missingModels.join(', ')}`,
          };
        }

        return {
          status: 'connected',
          provider: input.settings.modelProvider,
          checkedModels,
          message:
            'Connected to the model provider and verified the configured models.',
        };
      } catch (error) {
        return {
          status: 'failed',
          reason: 'provider-request-failed',
          message: 'Model provider request failed.',
          details: getErrorDetails(error),
        };
      }
    },
  };
}

async function resolveModelApiKey(
  providedApiKey: string | null | undefined,
  modelApiKeyReader: Pick<KeychainModelApiKeyReader, 'read'>,
): Promise<string | null> {
  if (typeof providedApiKey === 'string' && providedApiKey.trim().length > 0) {
    return providedApiKey;
  }

  const storedApiKey = await modelApiKeyReader.read();

  if (storedApiKey.status === 'found') {
    return storedApiKey.apiKey;
  }

  return null;
}

function getCheckedModels(settings: AppSettings): string[] {
  return Array.from(new Set([settings.visionModel, settings.summaryModel]));
}

function getMissingModelSettings(settings: AppSettings): string[] {
  const missing: string[] = [];

  if (settings.modelBaseUrl.trim().length === 0) {
    missing.push('modelBaseUrl');
  }

  if (settings.visionModel.trim().length === 0) {
    missing.push('visionModel');
  }

  if (settings.summaryModel.trim().length === 0) {
    missing.push('summaryModel');
  }

  return missing;
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function getErrorDetails(error: unknown): string {
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }

  return 'Unknown provider error.';
}
