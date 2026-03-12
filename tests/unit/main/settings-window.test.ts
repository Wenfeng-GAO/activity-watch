import { describe, expect, it, vi } from 'vitest';

import {
  createReusableSettingsWindowController,
  createSettingsWindowFactory,
} from '../../../src/main/settings-window.js';

describe('settings window factory', () => {
  it('creates a secure BrowserWindow and loads the settings renderer URL', async () => {
    const window = {
      loadFile: vi.fn(),
      loadURL: vi.fn(),
    };
    const createBrowserWindow = vi.fn(() => window);
    const factory = createSettingsWindowFactory({
      appName: 'Focus Watch',
      createBrowserWindow,
      preloadPath: '/tmp/activity-watch-preload.js',
      rendererTarget: {
        kind: 'url',
        url: 'http://127.0.0.1:5173',
        route: '/settings',
      },
    });

    const createdWindow = await factory.createWindow();

    expect(createBrowserWindow).toHaveBeenCalledWith({
      autoHideMenuBar: true,
      height: 720,
      show: false,
      title: 'Focus Watch Settings',
      width: 960,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        preload: '/tmp/activity-watch-preload.js',
        sandbox: true,
      },
    });
    expect(window.loadURL).toHaveBeenCalledWith('http://127.0.0.1:5173/#/settings');
    expect(createdWindow).toBe(window);
  });

  it('loads the packaged renderer entry for the settings surface', async () => {
    const window = {
      loadFile: vi.fn(),
      loadURL: vi.fn(),
    };
    const factory = createSettingsWindowFactory({
      createBrowserWindow: vi.fn(() => window),
      preloadPath: '/tmp/activity-watch-preload.js',
      rendererTarget: {
        kind: 'file',
        htmlPath: '/tmp/activity-watch/dist/renderer/index.html',
        route: '/settings',
      },
    });

    await factory.createWindow();

    expect(window.loadFile).toHaveBeenCalledWith(
      '/tmp/activity-watch/dist/renderer/index.html',
      { hash: '/settings' },
    );
    expect(window.loadURL).not.toHaveBeenCalled();
  });
});

describe('settings window reuse controller', () => {
  it('reuses and focuses the existing settings window on repeated opens', async () => {
    const firstWindow = createMockSettingsWindow();
    const factory = {
      createWindow: vi.fn(async () => firstWindow),
    };
    const controller = createReusableSettingsWindowController({ factory });

    const openedWindow = await controller.openWindow();
    const reusedWindow = await controller.openWindow();

    expect(factory.createWindow).toHaveBeenCalledTimes(1);
    expect(reusedWindow).toBe(openedWindow);
    expect(firstWindow.show).toHaveBeenCalledTimes(2);
    expect(firstWindow.focus).toHaveBeenCalledTimes(2);
  });

  it('creates a fresh settings window after the previous one closes', async () => {
    const firstWindow = createMockSettingsWindow();
    const secondWindow = createMockSettingsWindow();
    const factory = {
      createWindow: vi
        .fn<() => Promise<ReturnType<typeof createMockSettingsWindow>>>()
        .mockResolvedValueOnce(firstWindow)
        .mockResolvedValueOnce(secondWindow),
    };
    const controller = createReusableSettingsWindowController({ factory });

    await controller.openWindow();
    firstWindow.emitClosed();

    const reopenedWindow = await controller.openWindow();

    expect(factory.createWindow).toHaveBeenCalledTimes(2);
    expect(reopenedWindow).toBe(secondWindow);
    expect(secondWindow.show).toHaveBeenCalledTimes(1);
    expect(secondWindow.focus).toHaveBeenCalledTimes(1);
  });
});

function createMockSettingsWindow() {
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
