import { describe, expect, it, vi } from 'vitest';
import {
  createActivityWatchAppBootstrap,
  createActivityWatchDependencyContainer,
  createActivityWatchRuntimeStateController,
  createElectronTrayParticipant,
  createReusableSettingsWindowController,
  createTrayRefreshHelper,
  createRuntimeStateTrayRefreshParticipant,
  createSettingsWindowFactory,
  formatActivityWatchTrayStateLabel,
  type ActivityWatchAppBootstrapDependencies,
} from '../../src/main/index';

type LifecycleHarness = {
  events: string[];
  services: ActivityWatchAppBootstrapDependencies;
  scheduler: {
    start(): Promise<void>;
    stop(): Promise<void>;
  };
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
    scheduler: {
      async start() {
        events.push('scheduler:start');
      },
      async stop() {
        events.push('scheduler:stop');
      },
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
  return createActivityWatchRuntimeStateController({ kind: 'onboarding' });
}

function createReadyRuntimeState() {
  return createActivityWatchRuntimeStateController({ kind: 'running' });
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
      scheduler,
      singleInstance,
      secondInstance,
      windowClosePolicy,
      appSurface,
    } =
      createLifecycleHarness();
    const bootstrap = createActivityWatchAppBootstrap(
      createActivityWatchDependencyContainer({
        services,
        runtimeState: createReadyRuntimeState(),
        scheduler,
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
      'scheduler:start',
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
      'scheduler:start',
      'second-instance:register',
      'window-close-policy:register',
      'window-close-policy:unregister',
      'second-instance:unregister',
      'stop:background-services',
      'scheduler:stop',
      'stop:tray',
      'stop:windows',
      'stop:ipc',
    ]);
  });

  it('starts the scheduler after bootstrap participants when runtime state is ready', async () => {
    const { events, services, scheduler, singleInstance } =
      createLifecycleHarness();
    const bootstrap = createActivityWatchAppBootstrap(
      createActivityWatchDependencyContainer({
        services,
        runtimeState: createReadyRuntimeState(),
        scheduler,
        singleInstance,
      }),
    );

    await bootstrap.ready();

    expect(events).toEqual([
      'lock:acquire',
      'start:ipc',
      'start:windows',
      'start:tray',
      'start:background-services',
      'scheduler:start',
    ]);
  });

  it('skips scheduler startup when runtime state is not ready for background work', async () => {
    const { events, services, scheduler, singleInstance } =
      createLifecycleHarness();
    const bootstrap = createActivityWatchAppBootstrap(
      createActivityWatchDependencyContainer({
        services,
        runtimeState: createRuntimeState(),
        scheduler,
        singleInstance,
      }),
    );

    await bootstrap.ready();

    expect(events).toEqual([
      'lock:acquire',
      'start:ipc',
      'start:windows',
      'start:tray',
      'start:background-services',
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

  it('reveals the existing settings surface through one reusable window controller', async () => {
    const {
      services,
      singleInstance,
      secondInstance,
      windowClosePolicy,
      appSurface,
    } = createLifecycleHarness();
    const window = createMockBrowserWindow();
    const createBrowserWindow = vi.fn(() => window);
    const settingsController = createReusableSettingsWindowController({
      factory: createSettingsWindowFactory({
        appName: 'Activity Watch',
        createBrowserWindow,
        preloadPath: '/tmp/activity-watch-preload.js',
        rendererTarget: {
          kind: 'url',
          url: 'http://127.0.0.1:5173',
          route: '/settings',
        },
      }),
    });

    appSurface.reveal = async () => {
      await settingsController.openWindow();
    };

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
    await secondInstance.trigger();

    expect(createBrowserWindow).toHaveBeenCalledTimes(1);
    expect(window.loadURL).toHaveBeenCalledTimes(1);
    expect(window.loadURL).toHaveBeenCalledWith('http://127.0.0.1:5173/#/settings');
    expect(window.show).toHaveBeenCalledTimes(2);
    expect(window.focus).toHaveBeenCalledTimes(2);
  });

  it('wires tray startup and runtime-state refreshes through one native tray instance', () => {
    const tray = {
      destroy: vi.fn(),
      setContextMenu: vi.fn(),
      setToolTip: vi.fn(),
    };
    const createTray = vi.fn(() => tray);
    const nativeTray = createElectronTrayParticipant({
      createTray,
      icon: '/tmp/activity-watch/iconTemplate.png',
      tooltip: 'Activity Watch',
    });
    const buildContextMenu = vi.fn((template) => ({ template }));
    const runtimeState = createActivityWatchRuntimeStateController({
      kind: 'running',
    });
    const trayRuntimeState = createRuntimeStateTrayRefreshParticipant({
      runtimeState,
      refreshTray: createTrayRefreshHelper({
        nativeTray,
        formatStateLabel: formatActivityWatchTrayStateLabel,
        buildContextMenu,
      }),
      getSnapshot: () => ({
        nextCaptureLabel: 'Next capture at 09:10',
        todaySampleCount: 3,
        todayAnalyzedCount: 2,
      }),
    });

    nativeTray.start();
    trayRuntimeState.start();
    runtimeState.setState({
      kind: 'paused',
      resumeAt: new Date('2026-03-13T09:40:00.000Z'),
    });

    expect(createTray).toHaveBeenCalledTimes(1);
    expect(tray.setToolTip).toHaveBeenCalledWith('Activity Watch');
    expect(buildContextMenu).toHaveBeenCalledTimes(2);
    expect(tray.setContextMenu).toHaveBeenCalledTimes(2);
    expect(buildContextMenu).toHaveBeenNthCalledWith(
      1,
      expect.arrayContaining([
        expect.objectContaining({
          id: 'status.state',
          label: 'Running',
        }),
      ]),
    );
    expect(buildContextMenu).toHaveBeenNthCalledWith(
      2,
      expect.arrayContaining([
        expect.objectContaining({
          id: 'status.state',
          label: 'Paused until 09:40 UTC',
        }),
      ]),
    );
    expect(tray.setContextMenu).toHaveBeenNthCalledWith(1, {
      template: buildContextMenu.mock.calls[0]?.[0],
    });
    expect(tray.setContextMenu).toHaveBeenNthCalledWith(2, {
      template: buildContextMenu.mock.calls[1]?.[0],
    });
  });
});

function createMockBrowserWindow() {
  return {
    focus: vi.fn(),
    isDestroyed: vi.fn(() => false),
    loadFile: vi.fn(),
    loadURL: vi.fn(),
    on: vi.fn(),
    show: vi.fn(),
  };
}
