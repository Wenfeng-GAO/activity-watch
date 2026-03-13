import { describe, expect, it, vi } from 'vitest';

import { SETTINGS_IPC_CHANNELS } from '../../../src/shared/ipc.js';
import type {
  ActivityWatchModelConnectionTestInput,
  ActivityWatchModelConnectionTestResult,
  ActivityWatchSettingsSaveInput,
  ActivityWatchSettingsViewModel,
} from '../../../src/shared/settings.js';
import { createSettingsIpcParticipant } from '../../../src/main/settings-ipc.js';

describe('settings IPC wiring', () => {
  it('registers load, save, and connection-test handlers that delegate to the shared services without exposing secrets', async () => {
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
    const storedSettingsViewModel: ActivityWatchSettingsViewModel = {
      settings: storedSettings,
      hasModelApiKey: true,
    };
    const nextSettings = {
      ...storedSettings,
      captureIntervalMinutes: 5,
      launchAtLogin: true,
    };
    const saveInput: ActivityWatchSettingsSaveInput = {
      settings: nextSettings,
      modelApiKey: 'sk-new-123',
    };
    const testConnectionInput: ActivityWatchModelConnectionTestInput = {
      settings: nextSettings,
    };
    const testConnectionResult: ActivityWatchModelConnectionTestResult = {
      status: 'connected',
      provider: nextSettings.modelProvider,
      checkedModels: [nextSettings.visionModel, nextSettings.summaryModel],
      message: 'Connected to the provider.',
    };
    const ipcMain = {
      handle: vi.fn(),
      removeHandler: vi.fn(),
    };
    const settingsService = {
      load: vi.fn(async () => storedSettingsViewModel),
      save: vi.fn(async () => ({
        settings: nextSettings,
        hasModelApiKey: true,
      } satisfies ActivityWatchSettingsViewModel)),
    };
    const modelConnectionTestService = {
      testConnection: vi.fn(async () => testConnectionResult),
    };
    const electronApp = {
      setLoginItemSettings: vi.fn(),
    };
    const settingsIpc = createSettingsIpcParticipant({
      ipcMain,
      settingsService,
      modelConnectionTestService,
      electronApp,
    });

    await settingsIpc.start();

    expect(ipcMain.handle).toHaveBeenCalledTimes(3);
    expect(ipcMain.handle).toHaveBeenNthCalledWith(
      1,
      SETTINGS_IPC_CHANNELS.load,
      expect.any(Function),
    );
    expect(ipcMain.handle).toHaveBeenNthCalledWith(
      2,
      SETTINGS_IPC_CHANNELS.save,
      expect.any(Function),
    );
    expect(ipcMain.handle).toHaveBeenNthCalledWith(
      3,
      SETTINGS_IPC_CHANNELS.testConnection,
      expect.any(Function),
    );

    const loadHandler = ipcMain.handle.mock.calls[0]?.[1];
    const saveHandler = ipcMain.handle.mock.calls[1]?.[1];
    const testConnectionHandler = ipcMain.handle.mock.calls[2]?.[1];

    if (
      typeof loadHandler !== 'function' ||
      typeof saveHandler !== 'function' ||
      typeof testConnectionHandler !== 'function'
    ) {
      throw new Error('expected settings IPC handlers');
    }

    await expect(loadHandler()).resolves.toEqual(storedSettingsViewModel);
    await expect(saveHandler(undefined, saveInput)).resolves.toEqual({
      settings: nextSettings,
      hasModelApiKey: true,
    } satisfies ActivityWatchSettingsViewModel);
    await expect(
      testConnectionHandler(undefined, testConnectionInput),
    ).resolves.toEqual(testConnectionResult);
    expect(settingsService.load).toHaveBeenCalledTimes(1);
    expect(settingsService.save).toHaveBeenCalledWith(saveInput);
    expect(modelConnectionTestService.testConnection).toHaveBeenCalledWith(
      testConnectionInput,
    );
    expect(electronApp.setLoginItemSettings).toHaveBeenCalledWith({
      openAtLogin: true,
    });
  });

  it('registers settings handlers only once and removes them on stop', async () => {
    const ipcMain = {
      handle: vi.fn(),
      removeHandler: vi.fn(),
    };
    const settingsIpc = createSettingsIpcParticipant({
      ipcMain,
      settingsService: {
        load: vi.fn(),
        save: vi.fn(),
      },
      modelConnectionTestService: {
        testConnection: vi.fn(),
      },
      electronApp: {
        setLoginItemSettings: vi.fn(),
      },
    });

    await settingsIpc.start();
    await settingsIpc.start();
    await settingsIpc.stop();

    expect(ipcMain.handle).toHaveBeenCalledTimes(3);
    expect(ipcMain.removeHandler).toHaveBeenCalledTimes(3);
    expect(ipcMain.removeHandler).toHaveBeenNthCalledWith(
      1,
      SETTINGS_IPC_CHANNELS.load,
    );
    expect(ipcMain.removeHandler).toHaveBeenNthCalledWith(
      2,
      SETTINGS_IPC_CHANNELS.save,
    );
    expect(ipcMain.removeHandler).toHaveBeenNthCalledWith(
      3,
      SETTINGS_IPC_CHANNELS.testConnection,
    );
  });
});
