import type {
  ActivityWatchAppBootstrapDependencies,
  ActivityWatchBootstrapScheduler,
  ActivityWatchAppDependencyContainer,
  ActivityWatchExistingAppSurface,
  ActivityWatchSecondInstanceHandler,
  ActivityWatchSingleInstanceLock,
  ActivityWatchWindowClosePolicy,
} from './bootstrap.js';
import type { ActivityWatchRuntimeStateController } from './runtime-state-controller.js';

export type CreateActivityWatchDependencyContainerOptions = {
  appName?: string;
  services: ActivityWatchAppBootstrapDependencies;
  runtimeState: ActivityWatchRuntimeStateController;
  scheduler?: ActivityWatchBootstrapScheduler;
  singleInstance?: ActivityWatchSingleInstanceLock;
  secondInstance?: ActivityWatchSecondInstanceHandler;
  windowClosePolicy?: ActivityWatchWindowClosePolicy;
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
    scheduler: options.scheduler,
    singleInstance: options.singleInstance,
    secondInstance: options.secondInstance,
    windowClosePolicy: options.windowClosePolicy,
    appSurface: options.appSurface,
  };
}
