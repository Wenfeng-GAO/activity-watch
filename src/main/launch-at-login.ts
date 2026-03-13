import type { App } from 'electron';

import type { AppSettings } from '../lib/domain/config.js';
import type { AppSettingsRepository } from '../lib/storage/app-settings-repository.js';

export interface LaunchAtLoginDependencies {
  settingsRepository: Pick<AppSettingsRepository, 'get' | 'set'>;
  electronApp: Pick<App, 'getLoginItemSettings' | 'setLoginItemSettings'>;
}

export function applyStoredLaunchAtLoginSetting(
  dependencies: Pick<LaunchAtLoginDependencies, 'settingsRepository' | 'electronApp'>,
): AppSettings {
  const settings = dependencies.settingsRepository.get();

  syncLaunchAtLoginSetting(dependencies.electronApp, settings.launchAtLogin);

  return settings;
}

export function updateLaunchAtLoginSetting(
  dependencies: LaunchAtLoginDependencies & { launchAtLogin: boolean },
): AppSettings {
  const nextSettings = {
    ...dependencies.settingsRepository.get(),
    launchAtLogin: dependencies.launchAtLogin,
  };

  dependencies.settingsRepository.set(nextSettings);
  syncLaunchAtLoginSetting(dependencies.electronApp, nextSettings.launchAtLogin);

  return nextSettings;
}

export function syncLaunchAtLoginSetting(
  electronApp: Pick<App, 'setLoginItemSettings'>,
  launchAtLogin: boolean,
): void {
  electronApp.setLoginItemSettings({
    openAtLogin: launchAtLogin,
  });
}

export function readLaunchAtLoginSetting(
  electronApp: Pick<App, 'getLoginItemSettings'>,
): boolean {
  return electronApp.getLoginItemSettings().openAtLogin;
}
