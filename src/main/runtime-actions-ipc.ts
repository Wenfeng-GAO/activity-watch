import type { IpcMainInvokeEvent } from 'electron';

import {
  ACTION_IPC_CHANNELS,
  type ActivityWatchPauseAction,
} from '../shared/ipc.js';
import type { ActivityWatchBootstrapParticipant } from './bootstrap.js';

type RuntimeActionIpcMain = Pick<Electron.IpcMain, 'handle' | 'removeHandler'>;

export type ActivityWatchRuntimeActions = {
  captureNow: () => void | Promise<void>;
  generateSummary: () => void | Promise<void>;
  deleteTodayData: () => void | Promise<void>;
  openSummariesFolder: () => void | Promise<void>;
  openDataDirectory: () => void | Promise<void>;
  pause: (mode: ActivityWatchPauseAction) => void | Promise<void>;
  resume: () => void | Promise<void>;
};

export interface RuntimeActionsIpcDependencies {
  ipcMain: RuntimeActionIpcMain;
  actions: ActivityWatchRuntimeActions;
}

export function createRuntimeActionsIpcParticipant(
  dependencies: RuntimeActionsIpcDependencies,
): ActivityWatchBootstrapParticipant {
  let registered = false;

  return {
    start() {
      if (registered) {
        return;
      }

      dependencies.ipcMain.handle(ACTION_IPC_CHANNELS.captureNow, () =>
        dependencies.actions.captureNow(),
      );
      dependencies.ipcMain.handle(ACTION_IPC_CHANNELS.generateSummary, () =>
        dependencies.actions.generateSummary(),
      );
      dependencies.ipcMain.handle(ACTION_IPC_CHANNELS.deleteTodayData, () =>
        dependencies.actions.deleteTodayData(),
      );
      dependencies.ipcMain.handle(
        ACTION_IPC_CHANNELS.openSummariesFolder,
        () => dependencies.actions.openSummariesFolder(),
      );
      dependencies.ipcMain.handle(
        ACTION_IPC_CHANNELS.openDataDirectory,
        () => dependencies.actions.openDataDirectory(),
      );
      dependencies.ipcMain.handle(
        ACTION_IPC_CHANNELS.pause,
        (
          _event: IpcMainInvokeEvent,
          payload: { mode: ActivityWatchPauseAction },
        ) => dependencies.actions.pause(payload.mode),
      );
      dependencies.ipcMain.handle(ACTION_IPC_CHANNELS.resume, () =>
        dependencies.actions.resume(),
      );
      registered = true;
    },
    stop() {
      if (!registered) {
        return;
      }

      dependencies.ipcMain.removeHandler(ACTION_IPC_CHANNELS.captureNow);
      dependencies.ipcMain.removeHandler(ACTION_IPC_CHANNELS.generateSummary);
      dependencies.ipcMain.removeHandler(ACTION_IPC_CHANNELS.deleteTodayData);
      dependencies.ipcMain.removeHandler(
        ACTION_IPC_CHANNELS.openSummariesFolder,
      );
      dependencies.ipcMain.removeHandler(ACTION_IPC_CHANNELS.openDataDirectory);
      dependencies.ipcMain.removeHandler(ACTION_IPC_CHANNELS.pause);
      dependencies.ipcMain.removeHandler(ACTION_IPC_CHANNELS.resume);
      registered = false;
    },
  };
}
