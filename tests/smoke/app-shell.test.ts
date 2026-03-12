import { describe, expect, it } from 'vitest';
import { createActivityWatchAppBootstrap } from '../../src/main/index';

type LifecycleHarness = {
  events: string[];
  bootstrap: ReturnType<typeof createActivityWatchAppBootstrap>;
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
    bootstrap: createActivityWatchAppBootstrap({
      windows: createLifecycleService('windows'),
      tray: createLifecycleService('tray'),
      backgroundServices: createLifecycleService('background-services'),
    }),
  };
}

describe('app bootstrap contract', () => {
  it('orchestrates tray, window, and background service lifecycle hooks', async () => {
    const { bootstrap, events } = createLifecycleHarness();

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
