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

export type ActivityWatchAppDependencyContainer = {
  appName: string;
  services: ActivityWatchAppBootstrapDependencies;
};

export type ActivityWatchAppRuntime = {
  appName: string;
};

export type ActivityWatchAppBootstrap = {
  ready(): Promise<ActivityWatchAppRuntime>;
  beforeQuit(): Promise<void>;
};

export function createActivityWatchAppBootstrap(
  container: ActivityWatchAppDependencyContainer,
): ActivityWatchAppBootstrap {
  let runtime: ActivityWatchAppRuntime | undefined;

  return {
    async ready() {
      if (runtime) {
        return runtime;
      }

      await container.services.windows.start();
      await container.services.tray.start();
      await container.services.backgroundServices.start();

      runtime = { appName: container.appName };
      return runtime;
    },
    async beforeQuit() {
      if (!runtime) {
        return;
      }

      await container.services.backgroundServices.stop?.();
      await container.services.tray.stop?.();
      await container.services.windows.stop?.();

      runtime = undefined;
    },
  };
}
