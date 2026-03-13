import type { App, IpcMainInvokeEvent } from 'electron';

import type { AppSettings } from '../lib/domain/config.js';
import type { AppSettingsRepository } from '../lib/storage/app-settings-repository.js';
import { SETTINGS_IPC_CHANNELS } from '../shared/ipc.js';
import type { ActivityWatchBootstrapParticipant } from './bootstrap.js';
import { syncLaunchAtLoginSetting } from './launch-at-login.js';

type SettingsIpcMain = Pick<
  Electron.IpcMain,
  'handle' | 'removeHandler'
>;

export interface SettingsIpcDependencies {
  ipcMain: SettingsIpcMain;
  settingsRepository: Pick<AppSettingsRepository, 'get' | 'set'>;
  electronApp: Pick<App, 'setLoginItemSettings'>;
}

export function createSettingsIpcParticipant(
  dependencies: SettingsIpcDependencies,
): ActivityWatchBootstrapParticipant {
  let registered = false;

  return {
    start() {
      if (registered) {
        return;
      }

      dependencies.ipcMain.handle(SETTINGS_IPC_CHANNELS.load, () =>
        dependencies.settingsRepository.get(),
      );
      dependencies.ipcMain.handle(
        SETTINGS_IPC_CHANNELS.save,
        (_event: IpcMainInvokeEvent, settings: AppSettings) => {
          dependencies.settingsRepository.set(settings);
          syncLaunchAtLoginSetting(
            dependencies.electronApp,
            settings.launchAtLogin,
          );

          return settings;
        },
      );
      registered = true;
    },
    stop() {
      if (!registered) {
        return;
      }

      dependencies.ipcMain.removeHandler(SETTINGS_IPC_CHANNELS.load);
      dependencies.ipcMain.removeHandler(SETTINGS_IPC_CHANNELS.save);
      registered = false;
    },
  };
}
