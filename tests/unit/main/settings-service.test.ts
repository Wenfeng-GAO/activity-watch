import { describe, expect, it, vi } from 'vitest';

import type { ActivityWatchSettingsViewModel } from '../../../src/shared/settings.js';
import { createActivityWatchSettingsService } from '../../../src/main/settings-service.js';

describe('activity watch settings service', () => {
  it('loads repository settings with model api key presence and the real launch-at-login status', async () => {
    const storedSettings = {
      captureIntervalMinutes: 10,
      screenshotRetentionDays: 7,
      summaryGenerateTime: '21:30',
      excludedApps: ['Slack'],
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: false,
    };
    const settingsRepository = {
      get: vi.fn(() => storedSettings),
      set: vi.fn(),
    };
    const service = createActivityWatchSettingsService({
      settingsRepository,
      modelApiKeyReader: {
        read: vi.fn(async () => ({
          status: 'found',
          apiKey: 'sk-live-123',
        })),
      },
      modelApiKeyWriter: {
        write: vi.fn(async () => ({ status: 'saved' })),
      },
      modelApiKeyDeleter: {
        delete: vi.fn(async () => ({ status: 'deleted' })),
      },
      electronApp: {
        getLoginItemSettings: vi.fn(() => ({
          openAtLogin: true,
        })),
        setLoginItemSettings: vi.fn(),
      },
    });

    await expect(service.load()).resolves.toEqual({
      settings: {
        ...storedSettings,
        launchAtLogin: true,
      },
      hasModelApiKey: true,
    } satisfies ActivityWatchSettingsViewModel);
    expect(settingsRepository.set).toHaveBeenCalledWith({
      ...storedSettings,
      launchAtLogin: true,
    });
  });

  it('saves plain settings while syncing launch-at-login and persisting the api key in Keychain only', async () => {
    const nextSettings = {
      captureIntervalMinutes: 5,
      screenshotRetentionDays: 7,
      summaryGenerateTime: '21:30',
      excludedApps: ['Slack'],
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: true,
    };
    const settingsRepository = {
      get: vi.fn(() => nextSettings),
      set: vi.fn(),
    };
    const modelApiKeyWriter = {
      write: vi.fn(async () => ({ status: 'saved' as const })),
    };
    const electronApp = {
      getLoginItemSettings: vi.fn(() => ({
        openAtLogin: false,
      })),
      setLoginItemSettings: vi.fn(),
    };
    const service = createActivityWatchSettingsService({
      settingsRepository,
      modelApiKeyReader: {
        read: vi.fn(async () => ({
          status: 'found',
          apiKey: 'sk-live-123',
        })),
      },
      modelApiKeyWriter,
      modelApiKeyDeleter: {
        delete: vi.fn(async () => ({ status: 'deleted' as const })),
      },
      electronApp,
    });

    await expect(
      service.save({
        settings: nextSettings,
        modelApiKey: 'sk-live-123',
      }),
    ).resolves.toEqual({
      settings: nextSettings,
      hasModelApiKey: true,
    } satisfies ActivityWatchSettingsViewModel);
    expect(settingsRepository.set).toHaveBeenCalledWith(nextSettings);
    expect(modelApiKeyWriter.write).toHaveBeenCalledWith('sk-live-123');
    expect(electronApp.setLoginItemSettings).toHaveBeenCalledWith({
      openAtLogin: true,
    });
  });

  it('preserves the existing Keychain api key when save input omits the secret field', async () => {
    const settings = {
      captureIntervalMinutes: 5,
      screenshotRetentionDays: 7,
      summaryGenerateTime: '21:30',
      excludedApps: ['Slack'],
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: false,
    };
    const modelApiKeyWriter = {
      write: vi.fn(async () => ({ status: 'saved' as const })),
    };
    const modelApiKeyDeleter = {
      delete: vi.fn(async () => ({ status: 'deleted' as const })),
    };
    const service = createActivityWatchSettingsService({
      settingsRepository: {
        get: vi.fn(() => settings),
        set: vi.fn(),
      },
      modelApiKeyReader: {
        read: vi.fn(async () => ({
          status: 'found',
          apiKey: 'sk-existing-123',
        })),
      },
      modelApiKeyWriter,
      modelApiKeyDeleter,
      electronApp: {
        getLoginItemSettings: vi.fn(() => ({
          openAtLogin: false,
        })),
        setLoginItemSettings: vi.fn(),
      },
    });

    await expect(service.save({ settings })).resolves.toEqual({
      settings,
      hasModelApiKey: true,
    } satisfies ActivityWatchSettingsViewModel);
    expect(modelApiKeyWriter.write).not.toHaveBeenCalled();
    expect(modelApiKeyDeleter.delete).not.toHaveBeenCalled();
  });
});
