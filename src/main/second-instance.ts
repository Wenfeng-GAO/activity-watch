import type { App } from 'electron';

import type { ActivityWatchLifecycleHook, ActivityWatchSecondInstanceHandler } from './bootstrap.js';

export interface ElectronSecondInstanceDependencies {
  electronApp: Pick<App, 'off' | 'on'>;
}

export function createElectronSecondInstanceHandler(
  dependencies: ElectronSecondInstanceDependencies,
): ActivityWatchSecondInstanceHandler {
  let eventHandler: ((...args: unknown[]) => void) | undefined;

  return {
    register(onSecondInstance: ActivityWatchLifecycleHook) {
      eventHandler = () => {
        void onSecondInstance();
      };

      dependencies.electronApp.on('second-instance', eventHandler);
    },
    unregister() {
      if (!eventHandler) {
        return;
      }

      dependencies.electronApp.off('second-instance', eventHandler);
      eventHandler = undefined;
    },
  };
}
