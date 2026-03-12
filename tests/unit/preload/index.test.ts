import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AppSettings } from '../../../src/lib/domain/config.js';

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
    };
    const invoke = vi.fn(async (channel: string, payload?: unknown) => {
      if (channel === SETTINGS_IPC_CHANNELS.load) {
        return savedSettings;
      }

      if (channel === SETTINGS_IPC_CHANNELS.save) {
        return payload;
      }

      throw new Error(`unexpected channel: ${channel}`);
    });
    const api = createActivityWatchApi({ invoke });

    await expect(api.settings.load()).resolves.toEqual(savedSettings);
    await expect(api.settings.save(savedSettings)).resolves.toEqual(savedSettings);
    expect(invoke).toHaveBeenNthCalledWith(1, SETTINGS_IPC_CHANNELS.load);
    expect(invoke).toHaveBeenNthCalledWith(
      2,
      SETTINGS_IPC_CHANNELS.save,
      savedSettings,
    );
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
    expect(Object.keys(api)).toEqual(['settings']);
    expect(Object.keys(api.settings)).toEqual(['load', 'save']);
    expect('invoke' in api).toBe(false);
    expect('ipcRenderer' in api).toBe(false);
    expect(exposeInMainWorld).toHaveBeenCalledWith('activityWatch', api);
  });
});
