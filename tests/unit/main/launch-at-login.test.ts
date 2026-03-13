import { describe, expect, it, vi } from 'vitest';

import {
  applyStoredLaunchAtLoginSetting,
  readLaunchAtLoginSetting,
  updateLaunchAtLoginSetting,
} from '../../../src/main/launch-at-login.js';

describe('launch at login wiring', () => {
  it('loads the stored setting and applies it to the Electron app login item', () => {
    const settings = {
      captureIntervalMinutes: 10,
      screenshotRetentionDays: 7,
      summaryGenerateTime: '21:30',
      excludedApps: [],
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: true,
    };
    const settingsRepository = {
      get: vi.fn(() => settings),
    };
    const electronApp = {
      getLoginItemSettings: vi.fn(() => ({
        openAtLogin: false,
      })),
      setLoginItemSettings: vi.fn(),
    };

    expect(
      applyStoredLaunchAtLoginSetting({
        settingsRepository,
        electronApp,
      }),
    ).toEqual(settings);
    expect(electronApp.setLoginItemSettings).toHaveBeenCalledWith({
      openAtLogin: true,
    });
  });

  it('persists launch-at-login changes before syncing the Electron app setting', () => {
    const existingSettings = {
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
      get: vi.fn(() => existingSettings),
      set: vi.fn(),
    };
    const electronApp = {
      getLoginItemSettings: vi.fn(() => ({
        openAtLogin: false,
      })),
      setLoginItemSettings: vi.fn(),
    };

    expect(
      updateLaunchAtLoginSetting({
        settingsRepository,
        electronApp,
        launchAtLogin: true,
      }),
    ).toEqual({
      ...existingSettings,
      launchAtLogin: true,
    });
    expect(settingsRepository.set).toHaveBeenCalledWith({
      ...existingSettings,
      launchAtLogin: true,
    });
    expect(electronApp.setLoginItemSettings).toHaveBeenCalledWith({
      openAtLogin: true,
    });
  });

  it('reads the real launch-at-login status from Electron login item settings', () => {
    const electronApp = {
      getLoginItemSettings: vi.fn(() => ({
        openAtLogin: true,
      })),
    };

    expect(readLaunchAtLoginSetting(electronApp)).toBe(true);
    expect(electronApp.getLoginItemSettings).toHaveBeenCalledTimes(1);
  });
});
