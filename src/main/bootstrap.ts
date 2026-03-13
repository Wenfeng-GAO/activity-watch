import type { ActivityWatchSchedulerLifecycleController } from './scheduler.js';
import type { ActivityWatchRuntimeStateController } from './runtime-state-controller.js';
import type { ActivityWatchRuntimeState } from './runtime-state.js';

export type ActivityWatchLifecycleHook = () => void | Promise<void>;

export type ActivityWatchBootstrapParticipant = {
  start: ActivityWatchLifecycleHook;
  stop?: ActivityWatchLifecycleHook;
};

export type ActivityWatchSingleInstanceLock = {
  acquire: () => boolean | Promise<boolean>;
  abort?: ActivityWatchLifecycleHook;
};

export type ActivityWatchSecondInstanceHandler = {
  register: (onSecondInstance: ActivityWatchLifecycleHook) => void | Promise<void>;
  unregister?: ActivityWatchLifecycleHook;
};

export type ActivityWatchWindowClosePolicy = {
  register: ActivityWatchLifecycleHook;
  unregister?: ActivityWatchLifecycleHook;
};

export type ActivityWatchExistingAppSurface = {
  reveal: ActivityWatchLifecycleHook;
};

export type ActivityWatchBootstrapScheduler = Pick<
  ActivityWatchSchedulerLifecycleController,
  'start' | 'stop'
>;

export type ActivityWatchAppBootstrapDependencies = {
  ipc: ActivityWatchBootstrapParticipant;
  windows: ActivityWatchBootstrapParticipant;
  tray: ActivityWatchBootstrapParticipant;
  backgroundServices: ActivityWatchBootstrapParticipant;
};

export type ActivityWatchAppDependencyContainer = {
  appName: string;
  services: ActivityWatchAppBootstrapDependencies;
  runtimeState: ActivityWatchRuntimeStateController;
  scheduler?: ActivityWatchBootstrapScheduler;
  singleInstance?: ActivityWatchSingleInstanceLock;
  secondInstance?: ActivityWatchSecondInstanceHandler;
  windowClosePolicy?: ActivityWatchWindowClosePolicy;
  appSurface?: ActivityWatchExistingAppSurface;
};

export type ActivityWatchAppRuntime = {
  appName: string;
  started: true;
};

export type ActivityWatchAppStartupAborted = {
  appName: string;
  started: false;
  reason: 'single-instance-lock';
};

export type ActivityWatchAppBootstrap = {
  ready(): Promise<ActivityWatchAppRuntime | ActivityWatchAppStartupAborted>;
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

      const lockGranted = (await container.singleInstance?.acquire()) ?? true;

      if (!lockGranted) {
        await container.singleInstance?.abort?.();

        return {
          appName: container.appName,
          started: false,
          reason: 'single-instance-lock',
        };
      }

      await container.services.ipc.start();
      await container.services.windows.start();
      await container.services.tray.start();
      await container.services.backgroundServices.start();
      if (allowsSchedulerStart(container.runtimeState.getState())) {
        await container.scheduler?.start();
      }
      await container.secondInstance?.register(async () => {
        if (!runtime) {
          return;
        }

        await container.appSurface?.reveal();
      });
      await container.windowClosePolicy?.register();

      runtime = { appName: container.appName, started: true };
      return runtime;
    },
    async beforeQuit() {
      if (!runtime) {
        return;
      }

      await container.windowClosePolicy?.unregister?.();
      await container.secondInstance?.unregister?.();
      await container.services.backgroundServices.stop?.();
      await container.scheduler?.stop();
      await container.services.tray.stop?.();
      await container.services.windows.stop?.();
      await container.services.ipc.stop?.();

      runtime = undefined;
    },
  };
}

function allowsSchedulerStart(runtimeState: ActivityWatchRuntimeState): boolean {
  switch (runtimeState.kind) {
    case 'running':
    case 'degraded':
      return true;
    case 'onboarding':
    case 'needs_permission':
    case 'needs_model_config':
    case 'paused':
      return false;
  }
}
