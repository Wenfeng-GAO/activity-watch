import { describe, expect, it, vi } from 'vitest';

import { createDefaultSettings } from '../../src/lib/domain/config.js';
import { createActivityWatchDesktopApp } from '../../src/main/entry.js';

function createMockBrowserWindow() {
  const closedHandlers: Array<() => void> = [];

  return {
    focus: vi.fn(),
    isDestroyed: vi.fn(() => false),
    loadFile: vi.fn(async () => {}),
    loadURL: vi.fn(async () => {}),
    on: vi.fn((event: string, handler: () => void) => {
      if (event === 'closed') {
        closedHandlers.push(handler);
      }
    }),
    show: vi.fn(),
    close: vi.fn(() => {
      for (const handler of closedHandlers) {
        handler();
      }
    }),
  };
}

describe('main entry startup', () => {
  it('opens the onboarding surface on first launch startup', async () => {
    const window = createMockBrowserWindow();
    const createBrowserWindow = vi.fn(() => window);
    let storedSettings = createDefaultSettings();

    const desktopApp = createActivityWatchDesktopApp({
      createBrowserWindow,
      settingsRepository: {
        get: vi.fn(() => storedSettings),
        set: vi.fn((nextSettings) => {
          storedSettings = nextSettings;
        }),
      },
      preloadPath: '/tmp/activity-watch-preload.js',
      rendererTarget: {
        kind: 'url',
        url: 'http://127.0.0.1:5173',
      },
    });

    await desktopApp.start();

    expect(desktopApp.runtimeState.getState()).toEqual({ kind: 'onboarding' });
    expect(createBrowserWindow).toHaveBeenCalledTimes(1);
    expect(window.loadURL).toHaveBeenCalledWith(
      'http://127.0.0.1:5173/#/onboarding',
    );
    expect(window.show).toHaveBeenCalledTimes(1);
    expect(window.focus).toHaveBeenCalledTimes(1);
  });
});
