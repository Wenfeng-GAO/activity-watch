import { describe, expect, it } from 'vitest';
import {
  createActivityWatchAppBootstrap,
  createActivityWatchDependencyContainer,
  createActivityWatchRuntimeStateController,
  type ActivityWatchAppBootstrapDependencies,
} from '../../src/main/index';

type LifecycleHarness = {
  events: string[];
  services: ActivityWatchAppBootstrapDependencies;
  singleInstance: {
    acquire(): boolean;
    abort(): Promise<void>;
  };
  secondInstance: {
    register(handler: () => void | Promise<void>): void;
    unregister(): Promise<void>;
    trigger(): Promise<void>;
  };
  windowClosePolicy: {
    register(): Promise<void>;
    unregister(): Promise<void>;
  };
  appSurface: {
    reveal(): Promise<void>;
  };
};

function createLifecycleHarness(lockGranted = true): LifecycleHarness {
  const events: string[] = [];
  let secondInstanceHandler: (() => void | Promise<void>) | undefined;
  const createLifecycleService = (name: string) => ({
    async start() {
      events.push(`start:${name}`);
    },
    async stop() {
      events.push(`stop:${name}`);
    },
  });

  return {
    events,
    services: {
      ipc: createLifecycleService('ipc'),
      windows: createLifecycleService('windows'),
      tray: createLifecycleService('tray'),
      backgroundServices: createLifecycleService('background-services'),
    },
    singleInstance: {
      acquire() {
        events.push('lock:acquire');
        return lockGranted;
      },
      async abort() {
        events.push('lock:abort');
      },
    },
    secondInstance: {
      register(handler) {
        events.push('second-instance:register');
        secondInstanceHandler = handler;
      },
      async unregister() {
        events.push('second-instance:unregister');
        secondInstanceHandler = undefined;
      },
      async trigger() {
        events.push('second-instance:trigger');
        await secondInstanceHandler?.();
      },
    },
    windowClosePolicy: {
      async register() {
        events.push('window-close-policy:register');
      },
      async unregister() {
        events.push('window-close-policy:unregister');
      },
    },
    appSurface: {
      async reveal() {
        events.push('surface:reveal');
      },
    },
  };
}

function createRuntimeState() {
  return createActivityWatchRuntimeStateController({
    kind: 'onboarding',
  });
}

describe('app bootstrap contract', () => {
  it('assembles lifecycle services in a main-process dependency container', () => {
    const { services, singleInstance } = createLifecycleHarness();
    const runtimeState = createRuntimeState();

    const container = createActivityWatchDependencyContainer({
      appName: 'Focus Watch',
      services,
      singleInstance,
      runtimeState,
    });

    expect(container.appName).toBe('Focus Watch');
    expect(container.services).toBe(services);
    expect(container.singleInstance).toBe(singleInstance);
    expect(container.runtimeState).toBe(runtimeState);
  });

  it('requests a single-instance lock before starting runtime services', async () => {
    const {
      events,
      services,
      singleInstance,
      secondInstance,
      windowClosePolicy,
      appSurface,
    } =
      createLifecycleHarness();
    const bootstrap = createActivityWatchAppBootstrap(
      createActivityWatchDependencyContainer({
        services,
        runtimeState: createRuntimeState(),
        singleInstance,
        secondInstance,
        windowClosePolicy,
        appSurface,
      }),
    );

    const runtime = await bootstrap.ready();

    expect(runtime).toEqual({
      appName: 'Activity Watch',
      started: true,
    });
    expect(events).toEqual([
      'lock:acquire',
      'start:ipc',
      'start:windows',
      'start:tray',
      'start:background-services',
      'second-instance:register',
      'window-close-policy:register',
    ]);

    await bootstrap.beforeQuit();

    expect(events).toEqual([
      'lock:acquire',
      'start:ipc',
      'start:windows',
      'start:tray',
      'start:background-services',
      'second-instance:register',
      'window-close-policy:register',
      'window-close-policy:unregister',
      'second-instance:unregister',
      'stop:background-services',
      'stop:tray',
      'stop:windows',
      'stop:ipc',
    ]);
  });

  it('reveals the existing app surface when a second instance is opened', async () => {
    const {
      events,
      services,
      singleInstance,
      secondInstance,
      windowClosePolicy,
      appSurface,
    } =
      createLifecycleHarness();
    const bootstrap = createActivityWatchAppBootstrap(
      createActivityWatchDependencyContainer({
        services,
        runtimeState: createRuntimeState(),
        singleInstance,
        secondInstance,
        windowClosePolicy,
        appSurface,
      }),
    );

    await bootstrap.ready();
    await secondInstance.trigger();

    expect(events).toEqual([
      'lock:acquire',
      'start:ipc',
      'start:windows',
      'start:tray',
      'start:background-services',
      'second-instance:register',
      'window-close-policy:register',
      'second-instance:trigger',
      'surface:reveal',
    ]);
  });

  it('starts bootstrap participants only once across repeated ready calls', async () => {
    const { events, services, singleInstance } = createLifecycleHarness();
    const bootstrap = createActivityWatchAppBootstrap(
      createActivityWatchDependencyContainer({
        services,
        runtimeState: createRuntimeState(),
        singleInstance,
      }),
    );

    const firstRuntime = await bootstrap.ready();
    const secondRuntime = await bootstrap.ready();

    expect(firstRuntime).toEqual({
      appName: 'Activity Watch',
      started: true,
    });
    expect(secondRuntime).toBe(firstRuntime);
    expect(events).toEqual([
      'lock:acquire',
      'start:ipc',
      'start:windows',
      'start:tray',
      'start:background-services',
    ]);
  });

  it('aborts startup cleanly when another instance already holds the lock', async () => {
    const { events, services, singleInstance, secondInstance, appSurface } =
      createLifecycleHarness(false);
    const bootstrap = createActivityWatchAppBootstrap(
      createActivityWatchDependencyContainer({
        services,
        runtimeState: createRuntimeState(),
        singleInstance,
        secondInstance,
        appSurface,
      }),
    );

    const runtime = await bootstrap.ready();

    expect(runtime).toEqual({
      appName: 'Activity Watch',
      started: false,
      reason: 'single-instance-lock',
    });
    expect(events).toEqual(['lock:acquire', 'lock:abort']);

    await bootstrap.beforeQuit();

    expect(events).toEqual(['lock:acquire', 'lock:abort']);
  });
});
