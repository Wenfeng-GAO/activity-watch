import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AppSettings } from '../../../src/lib/domain/config.js';
import type { ActivityWatchPauseAction } from '../../../src/preload/index.js';
import type {
  ActivityWatchSettingsSaveInput,
  ActivityWatchSettingsViewModel,
} from '../../../src/shared/settings.js';

vi.mock('electron', () => ({
  contextBridge: {
    exposeInMainWorld: vi.fn(),
  },
  ipcRenderer: {
    invoke: vi.fn(),
  },
}));

describe('preload settings bridge', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('invokes typed settings load and save channels', async () => {
    const { SETTINGS_IPC_CHANNELS, createActivityWatchApi } = await import(
      '../../../src/preload/index.js'
    );
    const savedSettings: AppSettings = {
      captureIntervalMinutes: 5,
      screenshotRetentionDays: 14,
      summaryGenerateTime: '20:15',
      excludedApps: ['Slack'],
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: true,
    };
    const settingsViewModel: ActivityWatchSettingsViewModel = {
      settings: savedSettings,
      hasModelApiKey: true,
    };
    const saveInput: ActivityWatchSettingsSaveInput = {
      settings: savedSettings,
      modelApiKey: 'sk-live-123',
    };
    const invoke = vi.fn(async (channel: string, payload?: unknown) => {
      if (channel === SETTINGS_IPC_CHANNELS.load) {
        return settingsViewModel;
      }

      if (channel === SETTINGS_IPC_CHANNELS.save) {
        return {
          settings: (payload as ActivityWatchSettingsSaveInput).settings,
          hasModelApiKey: true,
        };
      }

      throw new Error(`unexpected channel: ${channel}`);
    });
    const api = createActivityWatchApi({ invoke });

    await expect(api.settings.load()).resolves.toEqual(settingsViewModel);
    await expect(api.settings.save(saveInput)).resolves.toEqual(
      settingsViewModel,
    );
    expect(invoke).toHaveBeenNthCalledWith(1, SETTINGS_IPC_CHANNELS.load);
    expect(invoke).toHaveBeenNthCalledWith(
      2,
      SETTINGS_IPC_CHANNELS.save,
      saveInput,
    );
  });

  it('invokes typed manual action channels', async () => {
    const { ACTION_IPC_CHANNELS, createActivityWatchApi } = await import(
      '../../../src/preload/index.js'
    );
    const invoke = vi.fn(async (channel: string, payload?: unknown) => ({
      channel,
      payload,
    }));
    const api = createActivityWatchApi({ invoke });
    const pauseMode: ActivityWatchPauseAction = 'until-end-of-day';

    await expect(api.actions.captureNow()).resolves.toEqual(undefined);
    await expect(api.actions.generateSummary()).resolves.toEqual(undefined);
    await expect(api.actions.pause(pauseMode)).resolves.toEqual(undefined);
    await expect(api.actions.resume()).resolves.toEqual(undefined);

    expect(invoke).toHaveBeenNthCalledWith(
      1,
      ACTION_IPC_CHANNELS.captureNow,
    );
    expect(invoke).toHaveBeenNthCalledWith(
      2,
      ACTION_IPC_CHANNELS.generateSummary,
    );
    expect(invoke).toHaveBeenNthCalledWith(
      3,
      ACTION_IPC_CHANNELS.pause,
      { mode: pauseMode },
    );
    expect(invoke).toHaveBeenNthCalledWith(4, ACTION_IPC_CHANNELS.resume);
  });

  it('exposes only the settings facade on the renderer global', async () => {
    const { installActivityWatchApi } = await import('../../../src/preload/index.js');
    const exposeInMainWorld = vi.fn();
    const target = {} as typeof globalThis;
    const api = installActivityWatchApi(target, {
      exposeInMainWorld,
      invoke: vi.fn(),
    });

    expect(target.activityWatch).toBe(api);
    expect(Object.keys(api)).toEqual(['settings', 'actions']);
    expect(Object.keys(api.settings)).toEqual(['load', 'save']);
    expect(Object.keys(api.actions)).toEqual([
      'captureNow',
      'generateSummary',
      'pause',
      'resume',
    ]);
    expect('invoke' in api).toBe(false);
    expect('ipcRenderer' in api).toBe(false);
    expect(exposeInMainWorld).toHaveBeenCalledWith('activityWatch', api);
  });
});
