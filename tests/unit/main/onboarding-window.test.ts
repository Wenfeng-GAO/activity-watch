import { describe, expect, it, vi } from 'vitest';

import { createOnboardingWindowFactory } from '../../../src/main/onboarding-window.js';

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
