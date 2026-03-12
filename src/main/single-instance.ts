import type { App } from 'electron';

import type { ActivityWatchSingleInstanceLock } from './bootstrap.js';

export interface ElectronSingleInstanceLockDependencies {
  electronApp: Pick<App, 'quit' | 'requestSingleInstanceLock'>;
}

export function createElectronSingleInstanceLock(
  dependencies: ElectronSingleInstanceLockDependencies,
): ActivityWatchSingleInstanceLock {
  return {
    acquire() {
      return dependencies.electronApp.requestSingleInstanceLock();
    },
    abort() {
      dependencies.electronApp.quit();
    },
  };
}
