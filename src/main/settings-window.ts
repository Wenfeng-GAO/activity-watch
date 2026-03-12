import type { BrowserWindow, BrowserWindowConstructorOptions } from 'electron';

export type ActivityWatchWindowRouteTarget =
  | {
      kind: 'url';
      url: string;
      route?: string;
    }
  | {
      kind: 'file';
      htmlPath: string;
      route?: string;
    };

export type ActivityWatchSettingsWindow = Pick<
  BrowserWindow,
  'focus' | 'isDestroyed' | 'loadFile' | 'loadURL' | 'on' | 'show'
>;

export type ActivityWatchSettingsWindowFactory = {
  createWindow(): Promise<ActivityWatchSettingsWindow>;
};

export type ActivityWatchSettingsWindowReuseController = {
  getWindow(): ActivityWatchSettingsWindow | undefined;
  openWindow(): Promise<ActivityWatchSettingsWindow>;
};

export type SettingsWindowFactoryDependencies = {
  appName?: string;
  createBrowserWindow: (
    options: BrowserWindowConstructorOptions,
  ) => ActivityWatchSettingsWindow;
  preloadPath: string;
  rendererTarget: ActivityWatchWindowRouteTarget;
};

export type SettingsWindowReuseControllerDependencies = {
  factory: ActivityWatchSettingsWindowFactory;
};

const DEFAULT_APP_NAME = 'Activity Watch';
const DEFAULT_WINDOW_WIDTH = 960;
const DEFAULT_WINDOW_HEIGHT = 720;

export function createSettingsWindowFactory(
  dependencies: SettingsWindowFactoryDependencies,
): ActivityWatchSettingsWindowFactory {
  return {
    async createWindow() {
      const window = dependencies.createBrowserWindow({
        autoHideMenuBar: true,
        height: DEFAULT_WINDOW_HEIGHT,
        show: false,
        title: `${dependencies.appName ?? DEFAULT_APP_NAME} Settings`,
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

export function createReusableSettingsWindowController(
  dependencies: SettingsWindowReuseControllerDependencies,
): ActivityWatchSettingsWindowReuseController {
  let currentWindow: ActivityWatchSettingsWindow | undefined;
  let pendingWindow: Promise<ActivityWatchSettingsWindow> | undefined;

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

function revealWindow(window: ActivityWatchSettingsWindow): void {
  window.show();
  window.focus();
}
