import type { Event } from 'electron';

import type { ActivityWatchWindowClosePolicy } from './bootstrap.js';

type ElectronWindowClosePolicyApp = {
  on(event: 'before-quit', listener: () => void): void;
  on(event: 'window-all-closed', listener: (event: Event) => void): void;
  off(event: 'before-quit', listener: () => void): void;
  off(event: 'window-all-closed', listener: (event: Event) => void): void;
};

export interface ElectronWindowClosePolicyDependencies {
  electronApp: ElectronWindowClosePolicyApp;
  platform?: NodeJS.Platform;
}

export function createElectronWindowClosePolicy(
  dependencies: ElectronWindowClosePolicyDependencies,
): ActivityWatchWindowClosePolicy {
  let allowQuit = false;
  let beforeQuitHandler: (() => void) | undefined;
  let windowAllClosedHandler: ((event: Event) => void) | undefined;

  return {
    register() {
      allowQuit = false;
      beforeQuitHandler = () => {
        allowQuit = true;
      };
      windowAllClosedHandler = (event) => {
        if ((dependencies.platform ?? process.platform) !== 'darwin') {
          return;
        }

        if (allowQuit) {
          return;
        }

        event.preventDefault();
      };

      dependencies.electronApp.on('before-quit', beforeQuitHandler);
      dependencies.electronApp.on('window-all-closed', windowAllClosedHandler);
    },
    unregister() {
      if (beforeQuitHandler) {
        dependencies.electronApp.off('before-quit', beforeQuitHandler);
        beforeQuitHandler = undefined;
      }

      if (windowAllClosedHandler) {
        dependencies.electronApp.off('window-all-closed', windowAllClosedHandler);
        windowAllClosedHandler = undefined;
      }

      allowQuit = false;
    },
  };
}
