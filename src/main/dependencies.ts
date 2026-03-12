import type {
  ActivityWatchAppBootstrapDependencies,
  ActivityWatchAppDependencyContainer,
  ActivityWatchSingleInstanceLock,
} from './bootstrap.js';

export type CreateActivityWatchDependencyContainerOptions = {
  appName?: string;
  services: ActivityWatchAppBootstrapDependencies;
  singleInstance?: ActivityWatchSingleInstanceLock;
};

const DEFAULT_APP_NAME = 'Activity Watch';

export function createActivityWatchDependencyContainer(
  options: CreateActivityWatchDependencyContainerOptions,
): ActivityWatchAppDependencyContainer {
  return {
    appName: options.appName ?? DEFAULT_APP_NAME,
    services: options.services,
    singleInstance: options.singleInstance,
  };
}
