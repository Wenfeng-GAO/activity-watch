import { describe, expect, it, vi } from 'vitest';

import { SETTINGS_IPC_CHANNELS } from '../../../src/shared/ipc.js';
import { createSettingsIpcParticipant } from '../../../src/main/settings-ipc.js';

describe('settings IPC wiring', () => {
  it('registers load and save handlers that round-trip settings through the repository', async () => {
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
    const nextSettings = {
      ...storedSettings,
      captureIntervalMinutes: 5,
      launchAtLogin: true,
    };
    const ipcMain = {
      handle: vi.fn(),
      removeHandler: vi.fn(),
    };
    const settingsRepository = {
      get: vi.fn(() => storedSettings),
      set: vi.fn(),
    };
    const electronApp = {
      setLoginItemSettings: vi.fn(),
    };
    const settingsIpc = createSettingsIpcParticipant({
      ipcMain,
      settingsRepository,
      electronApp,
    });

    await settingsIpc.start();

    expect(ipcMain.handle).toHaveBeenCalledTimes(2);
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

    const loadHandler = ipcMain.handle.mock.calls[0]?.[1];
    const saveHandler = ipcMain.handle.mock.calls[1]?.[1];

    if (typeof loadHandler !== 'function' || typeof saveHandler !== 'function') {
      throw new Error('expected settings IPC handlers');
    }

    expect(loadHandler()).toEqual(storedSettings);
    expect(saveHandler(undefined, nextSettings)).toEqual(nextSettings);
    expect(settingsRepository.get).toHaveBeenCalledTimes(1);
    expect(settingsRepository.set).toHaveBeenCalledWith(nextSettings);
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
      settingsRepository: {
        get: vi.fn(),
        set: vi.fn(),
      },
      electronApp: {
        setLoginItemSettings: vi.fn(),
      },
    });

    await settingsIpc.start();
    await settingsIpc.start();
    await settingsIpc.stop();

    expect(ipcMain.handle).toHaveBeenCalledTimes(2);
    expect(ipcMain.removeHandler).toHaveBeenCalledTimes(2);
    expect(ipcMain.removeHandler).toHaveBeenNthCalledWith(
      1,
      SETTINGS_IPC_CHANNELS.load,
    );
    expect(ipcMain.removeHandler).toHaveBeenNthCalledWith(
      2,
      SETTINGS_IPC_CHANNELS.save,
    );
  });
});
