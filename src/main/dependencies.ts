import type {
  ActivityWatchAppBootstrapDependencies,
  ActivityWatchAppDependencyContainer,
  ActivityWatchExistingAppSurface,
  ActivityWatchSecondInstanceHandler,
  ActivityWatchSingleInstanceLock,
} from './bootstrap.js';
import type { ActivityWatchRuntimeStateController } from './runtime-state-controller.js';

export type CreateActivityWatchDependencyContainerOptions = {
  appName?: string;
  services: ActivityWatchAppBootstrapDependencies;
  runtimeState: ActivityWatchRuntimeStateController;
  singleInstance?: ActivityWatchSingleInstanceLock;
  secondInstance?: ActivityWatchSecondInstanceHandler;
  appSurface?: ActivityWatchExistingAppSurface;
};

const DEFAULT_APP_NAME = 'Activity Watch';

export function createActivityWatchDependencyContainer(
  options: CreateActivityWatchDependencyContainerOptions,
): ActivityWatchAppDependencyContainer {
  return {
    appName: options.appName ?? DEFAULT_APP_NAME,
    services: options.services,
    runtimeState: options.runtimeState,
    singleInstance: options.singleInstance,
    secondInstance: options.secondInstance,
    appSurface: options.appSurface,
  };
}
