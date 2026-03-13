import type { BrowserWindow, BrowserWindowConstructorOptions } from 'electron';

import type { ActivityWatchWindowRouteTarget } from './settings-window.js';

export type ActivityWatchOnboardingWindow = Pick<
  BrowserWindow,
  'close' | 'focus' | 'isDestroyed' | 'loadFile' | 'loadURL' | 'on' | 'show'
>;

export type ActivityWatchOnboardingWindowFactory = {
  createWindow(): Promise<ActivityWatchOnboardingWindow>;
};

export type ActivityWatchOnboardingWindowReuseController = {
  getWindow(): ActivityWatchOnboardingWindow | undefined;
  openWindow(): Promise<ActivityWatchOnboardingWindow>;
};

export type OnboardingWindowFactoryDependencies = {
  appName?: string;
  createBrowserWindow: (
    options: BrowserWindowConstructorOptions,
  ) => ActivityWatchOnboardingWindow;
  preloadPath: string;
  rendererTarget: ActivityWatchWindowRouteTarget;
};

export type OnboardingWindowReuseControllerDependencies = {
  factory: ActivityWatchOnboardingWindowFactory;
};

const DEFAULT_APP_NAME = 'Activity Watch';
const DEFAULT_WINDOW_WIDTH = 960;
const DEFAULT_WINDOW_HEIGHT = 720;

export function createOnboardingWindowFactory(
  dependencies: OnboardingWindowFactoryDependencies,
): ActivityWatchOnboardingWindowFactory {
  return {
    async createWindow() {
      const window = dependencies.createBrowserWindow({
        autoHideMenuBar: true,
        height: DEFAULT_WINDOW_HEIGHT,
        show: false,
        title: `${dependencies.appName ?? DEFAULT_APP_NAME} Onboarding`,
        width: DEFAULT_WINDOW_WIDTH,
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
          preload: dependencies.preloadPath,
          sandbox: true,
        },
      });

      if (dependencies.rendererTarget.kind === 'url') {
        await window.loadURL(
          resolveWindowUrl(
            dependencies.rendererTarget.url,
            dependencies.rendererTarget.route,
          ),
        );
        return window;
      }

      await window.loadFile(dependencies.rendererTarget.htmlPath, {
        hash: normalizeRoute(dependencies.rendererTarget.route),
      });
      return window;
    },
  };
}

export function createReusableOnboardingWindowController(
  dependencies: OnboardingWindowReuseControllerDependencies,
): ActivityWatchOnboardingWindowReuseController {
  let currentWindow: ActivityWatchOnboardingWindow | undefined;
  let pendingWindow: Promise<ActivityWatchOnboardingWindow> | undefined;

  return {
    getWindow() {
      if (currentWindow?.isDestroyed()) {
        currentWindow = undefined;
      }

      return currentWindow;
    },
    async openWindow() {
      const existingWindow = this.getWindow();

      if (existingWindow) {
        revealWindow(existingWindow);
        return existingWindow;
      }

      if (!pendingWindow) {
        pendingWindow = dependencies.factory
          .createWindow()
          .then((window) => {
            currentWindow = window;
            window.on('closed', () => {
              if (currentWindow === window) {
                currentWindow = undefined;
              }
            });
            return window;
          })
          .finally(() => {
            pendingWindow = undefined;
          });
      }

      const window = await pendingWindow;
      revealWindow(window);
      return window;
    },
  };
}

function resolveWindowUrl(baseUrl: string, route?: string): string {
  const normalizedRoute = normalizeRoute(route);

  if (!normalizedRoute) {
    return baseUrl;
  }

  const resolved = new URL(baseUrl);
  resolved.hash = normalizedRoute;
  return resolved.toString();
}

function normalizeRoute(route?: string): string | undefined {
  if (!route) {
    return undefined;
  }

  const trimmed = route.trim();

  if (trimmed.length === 0) {
    return undefined;
  }

  const withoutHash = trimmed.replace(/^#/u, '');

  if (withoutHash.startsWith('/')) {
    return withoutHash;
  }

  return `/${withoutHash}`;
}

function revealWindow(window: ActivityWatchOnboardingWindow): void {
  window.show();
  window.focus();
}
