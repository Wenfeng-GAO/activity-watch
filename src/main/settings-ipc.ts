import type { IpcMainInvokeEvent } from 'electron';

import { SETTINGS_IPC_CHANNELS } from '../shared/ipc.js';
import type {
  ActivityWatchModelConnectionTestInput,
  ActivityWatchSettingsSaveInput,
} from '../shared/settings.js';
import type { ActivityWatchBootstrapParticipant } from './bootstrap.js';
import type { ActivityWatchModelConnectionTestService } from './model-connection-service.js';
import type { ActivityWatchSettingsService } from './settings-service.js';

type SettingsIpcMain = Pick<
  Electron.IpcMain,
  'handle' | 'removeHandler'
>;

export interface SettingsIpcDependencies {
  ipcMain: SettingsIpcMain;
  settingsService: Pick<ActivityWatchSettingsService, 'load' | 'save'>;
  modelConnectionTestService: Pick<
    ActivityWatchModelConnectionTestService,
    'testConnection'
  >;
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
        ) => dependencies.settingsService.save(input),
      );
      dependencies.ipcMain.handle(
        SETTINGS_IPC_CHANNELS.testConnection,
        (
          _event: IpcMainInvokeEvent,
          input: ActivityWatchModelConnectionTestInput,
        ) => dependencies.modelConnectionTestService.testConnection(input),
      );
      registered = true;
    },
    stop() {
      if (!registered) {
        return;
      }

      dependencies.ipcMain.removeHandler(SETTINGS_IPC_CHANNELS.load);
      dependencies.ipcMain.removeHandler(SETTINGS_IPC_CHANNELS.save);
      dependencies.ipcMain.removeHandler(SETTINGS_IPC_CHANNELS.testConnection);
      registered = false;
    },
  };
}
