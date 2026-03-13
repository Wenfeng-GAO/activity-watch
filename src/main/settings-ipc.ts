import type { App, IpcMainInvokeEvent } from 'electron';

import { SETTINGS_IPC_CHANNELS } from '../shared/ipc.js';
import type { ActivityWatchSettingsSaveInput } from '../shared/settings.js';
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
        async (
          _event: IpcMainInvokeEvent,
          input: ActivityWatchSettingsSaveInput,
        ) => {
          const viewModel = await dependencies.settingsService.save(input);
          syncLaunchAtLoginSetting(
            dependencies.electronApp,
            input.settings.launchAtLogin,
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
