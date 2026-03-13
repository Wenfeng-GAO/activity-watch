import type { App, IpcMainInvokeEvent } from 'electron';

import type { AppSettings } from '../lib/domain/config.js';
import type { AppSettingsRepository } from '../lib/storage/app-settings-repository.js';
import { SETTINGS_IPC_CHANNELS } from '../shared/ipc.js';
import type { ActivityWatchSettingsViewModel } from '../shared/settings.js';
import type { ActivityWatchBootstrapParticipant } from './bootstrap.js';
import { syncLaunchAtLoginSetting } from './launch-at-login.js';

type SettingsIpcMain = Pick<
  Electron.IpcMain,
  'handle' | 'removeHandler'
>;

export interface SettingsIpcDependencies {
  ipcMain: SettingsIpcMain;
  settingsRepository: Pick<AppSettingsRepository, 'get' | 'set'>;
  loadModelApiKeyPresence: () => boolean | Promise<boolean>;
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

      dependencies.ipcMain.handle(SETTINGS_IPC_CHANNELS.load, async () =>
        createSettingsViewModel(
          dependencies.settingsRepository.get(),
          await dependencies.loadModelApiKeyPresence(),
        ),
      );
      dependencies.ipcMain.handle(
        SETTINGS_IPC_CHANNELS.save,
        async (_event: IpcMainInvokeEvent, settings: AppSettings) => {
          dependencies.settingsRepository.set(settings);
          syncLaunchAtLoginSetting(
            dependencies.electronApp,
            settings.launchAtLogin,
          );

          return createSettingsViewModel(
            settings,
            await dependencies.loadModelApiKeyPresence(),
          );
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

function createSettingsViewModel(
  settings: AppSettings,
  hasModelApiKey: boolean,
): ActivityWatchSettingsViewModel {
  return {
    settings,
    hasModelApiKey,
  };
}
