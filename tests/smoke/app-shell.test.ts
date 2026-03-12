import { describe, expect, it } from 'vitest';
import {
  createActivityWatchAppBootstrap,
  createActivityWatchDependencyContainer,
  type ActivityWatchAppBootstrapDependencies,
} from '../../src/main/index';

type LifecycleHarness = {
  events: string[];
  services: ActivityWatchAppBootstrapDependencies;
  singleInstance: {
    acquire(): boolean;
    abort(): Promise<void>;
  };
};

function createLifecycleHarness(lockGranted = true): LifecycleHarness {
  const events: string[] = [];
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
  };
}

describe('app bootstrap contract', () => {
  it('assembles lifecycle services in a main-process dependency container', () => {
    const { services, singleInstance } = createLifecycleHarness();

    const container = createActivityWatchDependencyContainer({
      appName: 'Focus Watch',
      services,
      singleInstance,
    });

    expect(container.appName).toBe('Focus Watch');
    expect(container.services).toBe(services);
    expect(container.singleInstance).toBe(singleInstance);
  });

  it('requests a single-instance lock before starting runtime services', async () => {
    const { events, services, singleInstance } = createLifecycleHarness();
    const bootstrap = createActivityWatchAppBootstrap(
      createActivityWatchDependencyContainer({
        services,
        singleInstance,
      }),
    );

    const runtime = await bootstrap.ready();

    expect(runtime).toEqual({
      appName: 'Activity Watch',
      started: true,
    });
    expect(events).toEqual([
      'lock:acquire',
      'start:windows',
      'start:tray',
      'start:background-services',
    ]);

    await bootstrap.beforeQuit();

    expect(events).toEqual([
      'lock:acquire',
      'start:windows',
      'start:tray',
      'start:background-services',
      'stop:background-services',
      'stop:tray',
      'stop:windows',
    ]);
  });

  it('aborts startup cleanly when another instance already holds the lock', async () => {
    const { events, services, singleInstance } = createLifecycleHarness(false);
    const bootstrap = createActivityWatchAppBootstrap(
      createActivityWatchDependencyContainer({
        services,
        singleInstance,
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
