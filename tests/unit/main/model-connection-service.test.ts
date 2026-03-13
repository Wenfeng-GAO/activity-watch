import { describe, expect, it, vi } from 'vitest';

import type {
  ActivityWatchModelConnectionTestInput,
  ActivityWatchModelConnectionTestResult,
} from '../../../src/shared/settings.js';
import { createActivityWatchModelConnectionTestService } from '../../../src/main/model-connection-service.js';

describe('activity watch model connection test service', () => {
  it('returns a missing-api-key failure without calling fetch when no input or stored key is available', async () => {
    const fetchImpl = vi.fn();
    const service = createActivityWatchModelConnectionTestService({
      fetch: fetchImpl,
      modelApiKeyReader: {
        read: vi.fn(async () => ({ status: 'missing' as const })),
      },
    });

    await expect(
      service.testConnection({
        settings: createSettings(),
      }),
    ).resolves.toEqual({
      status: 'failed',
      reason: 'missing-api-key',
      message: 'Model API key is required before testing the connection.',
    } satisfies ActivityWatchModelConnectionTestResult);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('uses the configured settings and stored key to confirm provider connectivity', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(
        JSON.stringify({
          data: [{ id: 'gpt-4.1-mini' }, { id: 'o4-mini' }],
        }),
        {
          status: 200,
          headers: {
            'content-type': 'application/json',
          },
        },
      ),
    );
    const input = {
      settings: createSettings({
        visionModel: 'gpt-4.1-mini',
        summaryModel: 'o4-mini',
      }),
    } satisfies ActivityWatchModelConnectionTestInput;
    const service = createActivityWatchModelConnectionTestService({
      fetch: fetchImpl,
      modelApiKeyReader: {
        read: vi.fn(async () => ({
          status: 'found' as const,
          apiKey: 'sk-stored-123',
        })),
      },
    });

    await expect(service.testConnection(input)).resolves.toEqual({
      status: 'connected',
      provider: 'openai-compatible',
      checkedModels: ['gpt-4.1-mini', 'o4-mini'],
      message:
        'Connected to the model provider and verified the configured models.',
    } satisfies ActivityWatchModelConnectionTestResult);
    expect(fetchImpl).toHaveBeenCalledWith('https://example.com/v1/models', {
      method: 'GET',
      headers: {
        authorization: 'Bearer sk-stored-123',
      },
    });
  });

  it('returns a model-not-found failure when the configured models are not available from the provider', async () => {
    const service = createActivityWatchModelConnectionTestService({
      fetch: vi.fn(async () =>
        new Response(
          JSON.stringify({
            data: [{ id: 'gpt-4.1-mini' }],
          }),
          {
            status: 200,
            headers: {
              'content-type': 'application/json',
            },
          },
        ),
      ),
      modelApiKeyReader: {
        read: vi.fn(async () => ({
          status: 'found' as const,
          apiKey: 'sk-stored-123',
        })),
      },
    });

    await expect(
      service.testConnection({
        settings: createSettings({
          visionModel: 'gpt-4.1-mini',
          summaryModel: 'o4-mini',
        }),
      }),
    ).resolves.toEqual({
      status: 'failed',
      reason: 'model-not-found',
      message:
        'The provider did not report all configured models for this connection.',
      details: 'Missing models: o4-mini',
    } satisfies ActivityWatchModelConnectionTestResult);
  });

  it('returns a provider-request-failed result when the provider rejects the request', async () => {
    const service = createActivityWatchModelConnectionTestService({
      fetch: vi.fn(async () => new Response('Unauthorized', { status: 401 })),
      modelApiKeyReader: {
        read: vi.fn(async () => ({
          status: 'found' as const,
          apiKey: 'sk-stored-123',
        })),
      },
    });

    await expect(
      service.testConnection({
        settings: createSettings(),
      }),
    ).resolves.toEqual({
      status: 'failed',
      reason: 'provider-request-failed',
      message: 'Model provider request failed.',
      details: 'Provider returned status 401.',
    } satisfies ActivityWatchModelConnectionTestResult);
  });
});

function createSettings(overrides: Partial<ActivityWatchModelConnectionTestInput['settings']> = {}) {
  return {
    captureIntervalMinutes: 10,
    screenshotRetentionDays: 7,
    summaryGenerateTime: '21:30',
    excludedApps: ['Slack'],
    modelProvider: 'openai-compatible' as const,
    modelBaseUrl: 'https://example.com/v1/',
    visionModel: 'gpt-4.1-mini',
    summaryModel: 'gpt-4.1-mini',
    launchAtLogin: false,
    ...overrides,
  };
}
