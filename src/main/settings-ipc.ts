import type { App, IpcMainInvokeEvent } from 'electron';

import type { AppSettings } from '../lib/domain/config.js';
import { SETTINGS_IPC_CHANNELS } from '../shared/ipc.js';
import type { ActivityWatchBootstrapParticipant } from './bootstrap.js';
import type { ActivityWatchSettingsService } from './settings-service.js';
import { syncLaunchAtLoginSetting } from './launch-at-login.js';

type SettingsIpcMain = Pick<
  Electron.IpcMain,
  'handle' | 'removeHandler'
>;

export interface SettingsIpcDependencies {
  ipcMain: SettingsIpcMain;
  settingsService: Pick<ActivityWatchSettingsService, 'load' | 'save'>;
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
        dependencies.settingsService.load(),
      );
      dependencies.ipcMain.handle(
        SETTINGS_IPC_CHANNELS.save,
        async (_event: IpcMainInvokeEvent, settings: AppSettings) => {
          const viewModel = await dependencies.settingsService.save({
            settings,
          });
          syncLaunchAtLoginSetting(
            dependencies.electronApp,
            settings.launchAtLogin,
          );

          return viewModel;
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
