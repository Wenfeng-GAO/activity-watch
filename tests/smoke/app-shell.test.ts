import { describe, expect, it } from 'vitest';
import {
  createActivityWatchAppBootstrap,
  createActivityWatchDependencyContainer,
  type ActivityWatchAppBootstrapDependencies,
} from '../../src/main/index';

type LifecycleHarness = {
  events: string[];
  services: ActivityWatchAppBootstrapDependencies;
};

function createLifecycleHarness(): LifecycleHarness {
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
  };
}

describe('app bootstrap contract', () => {
  it('assembles lifecycle services in a main-process dependency container', () => {
    const { services } = createLifecycleHarness();

    const container = createActivityWatchDependencyContainer({
      appName: 'Focus Watch',
      services,
    });

    expect(container.appName).toBe('Focus Watch');
    expect(container.services).toBe(services);
  });

  it('orchestrates tray, window, and background service lifecycle hooks', async () => {
    const { events, services } = createLifecycleHarness();
    const bootstrap = createActivityWatchAppBootstrap(
      createActivityWatchDependencyContainer({
        services,
      }),
    );

    const runtime = await bootstrap.ready();

    expect(runtime.appName).toBe('Activity Watch');
    expect(events).toEqual([
      'start:windows',
      'start:tray',
      'start:background-services',
    ]);

    await bootstrap.beforeQuit();

    expect(events).toEqual([
      'start:windows',
      'start:tray',
      'start:background-services',
      'stop:background-services',
      'stop:tray',
      'stop:windows',
    ]);
  });
});
