import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AppSettings } from '../../../src/lib/domain/config.js';
import type { ActivityWatchPauseAction } from '../../../src/preload/index.js';
import type {
  ActivityWatchOnboardingPermissionStatus,
  ActivityWatchPermissionSnapshot,
} from '../../../src/shared/onboarding.js';
import type {
  ActivityWatchModelConnectionTestInput,
  ActivityWatchModelConnectionTestResult,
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

describe('preload bridge', () => {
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

  it('invokes the typed settings connection-test channel', async () => {
    const { SETTINGS_IPC_CHANNELS, createActivityWatchApi } = await import(
      '../../../src/preload/index.js'
    );
    const settings: AppSettings = {
      captureIntervalMinutes: 10,
      screenshotRetentionDays: 7,
      summaryGenerateTime: '21:00',
      excludedApps: ['Slack'],
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'o4-mini',
      launchAtLogin: false,
    };
    const connectionInput: ActivityWatchModelConnectionTestInput = {
      settings,
    };
    const connectionResult: ActivityWatchModelConnectionTestResult = {
      status: 'connected',
      provider: settings.modelProvider,
      checkedModels: [settings.visionModel, settings.summaryModel],
      message: 'Connected to the provider.',
    };
    const invoke = vi.fn(async (channel: string, payload?: unknown) => {
      if (channel === SETTINGS_IPC_CHANNELS.testConnection) {
        return connectionResult;
      }

      throw new Error(`unexpected channel: ${channel}`);
    });
    const api = createActivityWatchApi({ invoke });

    await expect(api.settings.testConnection(connectionInput)).resolves.toEqual(
      connectionResult,
    );
    expect(invoke).toHaveBeenCalledWith(
      SETTINGS_IPC_CHANNELS.testConnection,
      connectionInput,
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
    await expect(api.actions.deleteTodayData()).resolves.toEqual(undefined);
    await expect(api.actions.openSummariesFolder()).resolves.toEqual(undefined);
    await expect(api.actions.openDataDirectory()).resolves.toEqual(undefined);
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
      ACTION_IPC_CHANNELS.deleteTodayData,
    );
    expect(invoke).toHaveBeenNthCalledWith(
      4,
      ACTION_IPC_CHANNELS.openSummariesFolder,
    );
    expect(invoke).toHaveBeenNthCalledWith(
      5,
      ACTION_IPC_CHANNELS.openDataDirectory,
    );
    expect(invoke).toHaveBeenNthCalledWith(
      6,
      ACTION_IPC_CHANNELS.pause,
      { mode: pauseMode },
    );
    expect(invoke).toHaveBeenNthCalledWith(7, ACTION_IPC_CHANNELS.resume);
  });

  it('invokes typed onboarding channels without exposing Electron directly', async () => {
    const { ONBOARDING_IPC_CHANNELS, createActivityWatchApi } = await import(
      '../../../src/preload/index.js'
    );
    const settings: AppSettings = {
      captureIntervalMinutes: 10,
      screenshotRetentionDays: 7,
      summaryGenerateTime: '21:00',
      excludedApps: ['Slack'],
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: false,
    };
    const permissionStatus: ActivityWatchOnboardingPermissionStatus = 'granted';
    const permissions: ActivityWatchPermissionSnapshot = {
      screenRecording: permissionStatus,
      notifications: 'not-determined',
    };
    const testConnectionInput: ActivityWatchModelConnectionTestInput = {
      settings,
      modelApiKey: 'sk-test-123',
    };
    const connectionResult: ActivityWatchModelConnectionTestResult = {
      status: 'connected',
      provider: settings.modelProvider,
      checkedModels: [settings.visionModel],
      message: 'Connected to the provider.',
    };
    const completionInput: ActivityWatchSettingsSaveInput = {
      settings,
      modelApiKey: 'sk-test-123',
    };
    const invoke = vi.fn(async (channel: string, payload?: unknown) => {
      if (channel === ONBOARDING_IPC_CHANNELS.checkPermissions) {
        return permissions;
      }

      if (channel === ONBOARDING_IPC_CHANNELS.requestNotificationPermission) {
        return 'granted';
      }

      if (channel === ONBOARDING_IPC_CHANNELS.testConnection) {
        return connectionResult;
      }

      if (channel === ONBOARDING_IPC_CHANNELS.complete) {
        return { ok: true, payload };
      }

      throw new Error(`unexpected channel: ${channel}`);
    });
    const api = createActivityWatchApi({ invoke });

    await expect(api.onboarding.checkPermissions()).resolves.toEqual(permissions);
    await expect(api.onboarding.requestNotificationPermission()).resolves.toBe(
      'granted',
    );
    await expect(api.onboarding.testConnection(testConnectionInput)).resolves.toEqual(
      connectionResult,
    );
    await expect(api.onboarding.complete(completionInput)).resolves.toEqual(
      undefined,
    );
    expect(invoke).toHaveBeenNthCalledWith(
      1,
      ONBOARDING_IPC_CHANNELS.checkPermissions,
    );
    expect(invoke).toHaveBeenNthCalledWith(
      2,
      ONBOARDING_IPC_CHANNELS.requestNotificationPermission,
    );
    expect(invoke).toHaveBeenNthCalledWith(
      3,
      ONBOARDING_IPC_CHANNELS.testConnection,
      testConnectionInput,
    );
    expect(invoke).toHaveBeenNthCalledWith(
      4,
      ONBOARDING_IPC_CHANNELS.complete,
      completionInput,
    );
  });

  it('exposes only the typed renderer facades on the renderer global', async () => {
    const { installActivityWatchApi } = await import('../../../src/preload/index.js');
    const exposeInMainWorld = vi.fn();
    const target = {} as typeof globalThis;
    const api = installActivityWatchApi(target, {
      exposeInMainWorld,
      invoke: vi.fn(),
    });

    expect(target.activityWatch).toBe(api);
    expect(Object.keys(api)).toEqual(['settings', 'actions', 'onboarding']);
    expect(Object.keys(api.settings)).toEqual([
      'load',
      'save',
      'testConnection',
    ]);
    expect(Object.keys(api.actions)).toEqual([
      'captureNow',
      'generateSummary',
      'deleteTodayData',
      'openSummariesFolder',
      'openDataDirectory',
      'pause',
      'resume',
    ]);
    expect(Object.keys(api.onboarding)).toEqual([
      'checkPermissions',
      'requestNotificationPermission',
      'testConnection',
      'complete',
    ]);
    expect('invoke' in api).toBe(false);
    expect('ipcRenderer' in api).toBe(false);
    expect(exposeInMainWorld).toHaveBeenCalledWith('activityWatch', api);
  });
});
