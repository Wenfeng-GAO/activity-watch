import { ONBOARDING_IPC_CHANNELS } from '../shared/ipc.js';
import type { ActivityWatchBootstrapParticipant } from './bootstrap.js';
import type {
  ActivityWatchNotificationPermissionRequester,
  ActivityWatchPermissionChecker,
} from './permissions.js';

type OnboardingIpcMain = Pick<Electron.IpcMain, 'handle' | 'removeHandler'>;

export interface OnboardingIpcDependencies {
  ipcMain: OnboardingIpcMain;
  permissionChecker: Pick<ActivityWatchPermissionChecker, 'check'>;
  notificationPermissionRequester: Pick<
    ActivityWatchNotificationPermissionRequester,
    'request'
  >;
}

export function createOnboardingIpcParticipant(
  dependencies: OnboardingIpcDependencies,
): ActivityWatchBootstrapParticipant {
  let registered = false;

  return {
    start() {
      if (registered) {
        return;
      }

      dependencies.ipcMain.handle(ONBOARDING_IPC_CHANNELS.checkPermissions, () =>
        dependencies.permissionChecker.check(),
      );
      dependencies.ipcMain.handle(
        ONBOARDING_IPC_CHANNELS.requestNotificationPermission,
        () => dependencies.notificationPermissionRequester.request(),
      );
      registered = true;
    },
    stop() {
      if (!registered) {
        return;
      }

      dependencies.ipcMain.removeHandler(ONBOARDING_IPC_CHANNELS.checkPermissions);
      dependencies.ipcMain.removeHandler(
        ONBOARDING_IPC_CHANNELS.requestNotificationPermission,
      );
      registered = false;
    },
  };
}
