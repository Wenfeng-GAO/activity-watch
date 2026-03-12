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
  'loadFile' | 'loadURL'
>;

export type ActivityWatchSettingsWindowFactory = {
  createWindow(): Promise<ActivityWatchSettingsWindow>;
};

export type SettingsWindowFactoryDependencies = {
  appName?: string;
  createBrowserWindow: (
    options: BrowserWindowConstructorOptions,
  ) => ActivityWatchSettingsWindow;
  preloadPath: string;
  rendererTarget: ActivityWatchWindowRouteTarget;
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
