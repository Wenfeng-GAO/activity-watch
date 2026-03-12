import { describe, expect, it, vi } from 'vitest';

import {
  createOnboardingWindowFactory,
  createReusableOnboardingWindowController,
} from '../../../src/main/onboarding-window.js';

describe('onboarding window factory', () => {
  it('creates a secure BrowserWindow and loads the onboarding renderer URL', async () => {
    const window = {
      loadFile: vi.fn(),
      loadURL: vi.fn(),
    };
    const createBrowserWindow = vi.fn(() => window);
    const factory = createOnboardingWindowFactory({
      appName: 'Focus Watch',
      createBrowserWindow,
      preloadPath: '/tmp/activity-watch-preload.js',
      rendererTarget: {
        kind: 'url',
        route: '/onboarding',
        url: 'http://127.0.0.1:5173',
      },
    });

    const createdWindow = await factory.createWindow();

    expect(createBrowserWindow).toHaveBeenCalledWith({
      autoHideMenuBar: true,
      height: 720,
      show: false,
      title: 'Focus Watch Onboarding',
      width: 960,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        preload: '/tmp/activity-watch-preload.js',
        sandbox: true,
      },
    });
    expect(window.loadURL).toHaveBeenCalledWith('http://127.0.0.1:5173/#/onboarding');
    expect(createdWindow).toBe(window);
  });

  it('loads the packaged renderer entry for the onboarding surface', async () => {
    const window = {
      loadFile: vi.fn(),
      loadURL: vi.fn(),
    };
    const factory = createOnboardingWindowFactory({
      createBrowserWindow: vi.fn(() => window),
      preloadPath: '/tmp/activity-watch-preload.js',
      rendererTarget: {
        htmlPath: '/tmp/activity-watch/dist/renderer/index.html',
        kind: 'file',
        route: '/onboarding',
      },
    });

    await factory.createWindow();

    expect(window.loadFile).toHaveBeenCalledWith(
      '/tmp/activity-watch/dist/renderer/index.html',
      { hash: '/onboarding' },
    );
    expect(window.loadURL).not.toHaveBeenCalled();
  });
});

describe('onboarding window reuse controller', () => {
  it('reuses and focuses the existing onboarding window on repeated opens', async () => {
    const firstWindow = createMockOnboardingWindow();
    const factory = {
      createWindow: vi.fn(async () => firstWindow),
    };
    const controller = createReusableOnboardingWindowController({ factory });

    const openedWindow = await controller.openWindow();
    const reusedWindow = await controller.openWindow();

    expect(factory.createWindow).toHaveBeenCalledTimes(1);
    expect(reusedWindow).toBe(openedWindow);
    expect(firstWindow.show).toHaveBeenCalledTimes(2);
    expect(firstWindow.focus).toHaveBeenCalledTimes(2);
  });

  it('reuses the in-flight onboarding window creation on concurrent opens', async () => {
    const firstWindow = createMockOnboardingWindow();
    let resolveWindow:
      | ((window: ReturnType<typeof createMockOnboardingWindow>) => void)
      | undefined;
    const factory = {
      createWindow: vi.fn(
        () =>
          new Promise<ReturnType<typeof createMockOnboardingWindow>>((resolve) => {
            resolveWindow = resolve;
          }),
      ),
    };
    const controller = createReusableOnboardingWindowController({ factory });

    const firstOpen = controller.openWindow();
    const secondOpen = controller.openWindow();

    expect(factory.createWindow).toHaveBeenCalledTimes(1);

    resolveWindow?.(firstWindow);
    const [openedWindow, reusedWindow] = await Promise.all([firstOpen, secondOpen]);

    expect(openedWindow).toBe(firstWindow);
    expect(reusedWindow).toBe(firstWindow);
    expect(firstWindow.show).toHaveBeenCalledTimes(2);
    expect(firstWindow.focus).toHaveBeenCalledTimes(2);
  });

  it('creates a fresh onboarding window after the previous one closes', async () => {
    const firstWindow = createMockOnboardingWindow();
    const secondWindow = createMockOnboardingWindow();
    const factory = {
      createWindow: vi
        .fn<() => Promise<ReturnType<typeof createMockOnboardingWindow>>>()
        .mockResolvedValueOnce(firstWindow)
        .mockResolvedValueOnce(secondWindow),
    };
    const controller = createReusableOnboardingWindowController({ factory });

    await controller.openWindow();
    firstWindow.emitClosed();

    const reopenedWindow = await controller.openWindow();

    expect(factory.createWindow).toHaveBeenCalledTimes(2);
    expect(reopenedWindow).toBe(secondWindow);
    expect(secondWindow.show).toHaveBeenCalledTimes(1);
    expect(secondWindow.focus).toHaveBeenCalledTimes(1);
  });
});

function createMockOnboardingWindow() {
  let destroyed = false;
  let onClosed: (() => void) | undefined;

  return {
    emitClosed() {
      destroyed = true;
      onClosed?.();
    },
    focus: vi.fn(),
    isDestroyed: vi.fn(() => destroyed),
    loadFile: vi.fn(),
    loadURL: vi.fn(),
    on: vi.fn((event: string, listener: () => void) => {
      if (event === 'closed') {
        onClosed = listener;
      }

      return undefined;
    }),
    show: vi.fn(),
  };
}
