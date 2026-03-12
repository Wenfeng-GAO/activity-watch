export type ActivityWatchLifecycleHook = () => void | Promise<void>;

export type ActivityWatchBootstrapParticipant = {
  start: ActivityWatchLifecycleHook;
  stop?: ActivityWatchLifecycleHook;
};

export type ActivityWatchAppBootstrapDependencies = {
  windows: ActivityWatchBootstrapParticipant;
  tray: ActivityWatchBootstrapParticipant;
  backgroundServices: ActivityWatchBootstrapParticipant;
};

export type ActivityWatchAppRuntime = {
  appName: string;
};

export type ActivityWatchAppBootstrap = {
  ready(): Promise<ActivityWatchAppRuntime>;
  beforeQuit(): Promise<void>;
};

export type CreateActivityWatchAppBootstrapOptions = {
  appName?: string;
};

const DEFAULT_APP_NAME = 'Activity Watch';

export function createActivityWatchAppBootstrap(
  dependencies: ActivityWatchAppBootstrapDependencies,
  options: CreateActivityWatchAppBootstrapOptions = {},
): ActivityWatchAppBootstrap {
  const appName = options.appName ?? DEFAULT_APP_NAME;
  let runtime: ActivityWatchAppRuntime | undefined;

  return {
    async ready() {
      if (runtime) {
        return runtime;
      }

      await dependencies.windows.start();
      await dependencies.tray.start();
      await dependencies.backgroundServices.start();

      runtime = { appName };
      return runtime;
    },
    async beforeQuit() {
      if (!runtime) {
        return;
      }

      await dependencies.backgroundServices.stop?.();
      await dependencies.tray.stop?.();
      await dependencies.windows.stop?.();

      runtime = undefined;
    },
  };
}
