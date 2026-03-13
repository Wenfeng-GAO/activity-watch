import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { App, BrowserWindow, BrowserWindowConstructorOptions } from 'electron';

import { createAppSettingsRepository } from '../lib/storage/app-settings-repository.js';
import type { AppSettingsRepository } from '../lib/storage/app-settings-repository.js';
import { openDatabase } from '../lib/storage/db.js';
import { buildAppDataPaths } from '../lib/utils/paths.js';
import {
  createActivityWatchAppBootstrap,
  type ActivityWatchAppBootstrap,
  type ActivityWatchBootstrapParticipant,
  type ActivityWatchExistingAppSurface,
} from './bootstrap.js';
import { createActivityWatchDependencyContainer } from './dependencies.js';
import {
  createKeychainModelApiKeyDeleter,
  createKeychainModelApiKeyReader,
  createKeychainModelApiKeyWriter,
} from './keychain-model-api-key.js';
import { createActivityWatchModelConnectionTestService } from './model-connection-service.js';
import {
  createActivityWatchOnboardingCompletionAction,
} from './onboarding-completion.js';
import { createOnboardingIpcParticipant } from './onboarding-ipc.js';
import {
  createActivityWatchNotificationPermissionRequester,
  createActivityWatchPermissionChecker,
} from './permissions.js';
import {
  createOnboardingWindowFactory,
  createReusableOnboardingWindowController,
} from './onboarding-window.js';
import { createActivityWatchRuntimeStateController } from './runtime-state-controller.js';
import type { ActivityWatchRuntimeState } from './runtime-state.js';
import { createActivityWatchSettingsService } from './settings-service.js';
import { createSettingsIpcParticipant } from './settings-ipc.js';
import {
  createReusableSettingsWindowController,
  createSettingsWindowFactory,
  type ActivityWatchWindowRouteTarget,
} from './settings-window.js';

type CreateBrowserWindow = (
  options: BrowserWindowConstructorOptions,
) => Pick<
  BrowserWindow,
  'close' | 'focus' | 'isDestroyed' | 'loadFile' | 'loadURL' | 'on' | 'show'
>;

type EntryAppLike = {
  getLoginItemSettings(): { openAtLogin: boolean };
  getPath(name: 'userData'): string;
  on(event: 'before-quit', listener: () => void): void;
  quit(): void;
  requestSingleInstanceLock(): boolean;
  setLoginItemSettings(settings: { openAtLogin: boolean }): void;
  whenReady(): Promise<void>;
};

type EntryIpcMainLike = Pick<Electron.IpcMain, 'handle' | 'removeHandler'>;

type DesktopAppDependencies = {
  appName?: string;
  createBrowserWindow: CreateBrowserWindow;
  databasePath?: string;
  electronApp?: EntryAppLike;
  getNotificationPermissionStatus?: () =>
    | 'not-determined'
    | 'granted'
    | 'denied'
    | 'restricted'
    | 'unknown'
    | Promise<'not-determined' | 'granted' | 'denied' | 'restricted' | 'unknown'>;
  getScreenRecordingAccessStatus?: () =>
    | 'not-determined'
    | 'granted'
    | 'denied'
    | 'restricted'
    | 'unknown'
    | Promise<'not-determined' | 'granted' | 'denied' | 'restricted' | 'unknown'>;
  ipcMain?: EntryIpcMainLike;
  settingsRepository?: Pick<AppSettingsRepository, 'get' | 'set'>;
  modelApiKeyStore?: {
    read(): Promise<string | null | undefined>;
    write(apiKey: string): Promise<void>;
    delete(): Promise<boolean>;
  };
  preloadPath: string;
  rendererTarget: {
    kind: 'url' | 'file';
    url?: string;
    htmlPath?: string;
  };
  requestNotificationPermission?: () => void | Promise<void>;
};

export type ActivityWatchDesktopApp = {
  appBootstrap: ActivityWatchAppBootstrap;
  beforeQuit(): Promise<void>;
  runtimeState: ReturnType<typeof createActivityWatchRuntimeStateController>;
  start(): Promise<void>;
};

const DEFAULT_APP_NAME = 'Activity Watch';

export function createActivityWatchDesktopApp(
  dependencies: DesktopAppDependencies,
): ActivityWatchDesktopApp {
  const runtimeState = createActivityWatchRuntimeStateController({
    kind: 'onboarding',
  });
  const databasePath =
    dependencies.databasePath ??
    path.join(resolveAppDataDir(dependencies.electronApp), 'data', 'activity-watch.sqlite');
  const db = dependencies.settingsRepository
    ? undefined
    : openDatabase(databasePath);
  const settingsRepository =
    dependencies.settingsRepository ??
    createAppSettingsRepository(db as NonNullable<typeof db>);
  const modelApiKeyStore = dependencies.modelApiKeyStore ?? createVolatileModelApiKeyStore();
  const electronApp = dependencies.electronApp ?? createFallbackElectronApp();
  const baseRendererTarget = toWindowRouteTarget(dependencies.rendererTarget);
  const onboardingWindowController = createReusableOnboardingWindowController({
    factory: createOnboardingWindowFactory({
      appName: dependencies.appName ?? DEFAULT_APP_NAME,
      createBrowserWindow: dependencies.createBrowserWindow,
      preloadPath: dependencies.preloadPath,
      rendererTarget: withRoute(baseRendererTarget, '/onboarding'),
    }),
  });
  const settingsWindowController = createReusableSettingsWindowController({
    factory: createSettingsWindowFactory({
      appName: dependencies.appName ?? DEFAULT_APP_NAME,
      createBrowserWindow: dependencies.createBrowserWindow,
      preloadPath: dependencies.preloadPath,
      rendererTarget: withRoute(baseRendererTarget, '/settings'),
    }),
  });
  const permissionChecker = createActivityWatchPermissionChecker({
    getScreenRecordingAccessStatus:
      dependencies.getScreenRecordingAccessStatus ?? (() => 'not-determined'),
    // macOS notification permission is not surfaced consistently in the main process.
    getNotificationPermissionStatus:
      dependencies.getNotificationPermissionStatus ?? (() => 'granted'),
  });
  const notificationPermissionRequester =
    createActivityWatchNotificationPermissionRequester({
      requestNotificationPermission:
        dependencies.requestNotificationPermission ?? (() => {}),
      getNotificationPermissionStatus:
        dependencies.getNotificationPermissionStatus ?? (() => 'granted'),
    });
  const settingsService = createActivityWatchSettingsService({
    settingsRepository,
    modelApiKeyReader: createKeychainModelApiKeyReader({
      readPassword: () => modelApiKeyStore.read(),
    }),
    modelApiKeyWriter: createKeychainModelApiKeyWriter({
      writePassword: (_service, _account, apiKey) => modelApiKeyStore.write(apiKey),
    }),
    modelApiKeyDeleter: createKeychainModelApiKeyDeleter({
      deletePassword: () => modelApiKeyStore.delete(),
    }),
    electronApp: createSettingsElectronAppAdapter(electronApp),
  });
  const ipcParticipant = createMainIpcParticipant({
    ipcMain: dependencies.ipcMain ?? createFallbackIpcMain(),
    permissionChecker,
    notificationPermissionRequester,
    runtimeState,
    settingsService,
    onboardingWindowController,
  });
  const windowsParticipant = createDesktopWindowsParticipant({
    runtimeState,
    onboardingWindowController,
    settingsWindowController,
  });
  const appSurface = createDesktopAppSurface({
    runtimeState,
    onboardingWindowController,
    settingsWindowController,
  });
  const backgroundServices = createDatabaseLifecycleParticipant(() => db?.close());

  const appBootstrap = createActivityWatchAppBootstrap(
    createActivityWatchDependencyContainer({
      appName: dependencies.appName ?? DEFAULT_APP_NAME,
      services: {
        ipc: ipcParticipant,
        windows: windowsParticipant,
        tray: createNoopParticipant(),
        backgroundServices,
      },
      runtimeState,
      appSurface,
    }),
  );

  return {
    appBootstrap,
    async start() {
      await appBootstrap.ready();
    },
    async beforeQuit() {
      await appBootstrap.beforeQuit();
    },
    runtimeState,
  };
}

export function registerActivityWatchDesktopApp(
  dependencies: {
    electronApp: EntryAppLike;
    desktopApp: Pick<ActivityWatchDesktopApp, 'beforeQuit' | 'start'>;
  },
): void {
  void dependencies.electronApp.whenReady().then(() => dependencies.desktopApp.start());
  dependencies.electronApp.on('before-quit', () => {
    void dependencies.desktopApp.beforeQuit();
  });
}

export async function installDefaultActivityWatchDesktopApp(): Promise<ActivityWatchDesktopApp> {
  const electron = await import('electron');
  const desktopApp = createActivityWatchDesktopApp({
    createBrowserWindow: (options) => new electron.BrowserWindow(options),
    electronApp: electron.app,
    getScreenRecordingAccessStatus: () =>
      electron.systemPreferences.getMediaAccessStatus('screen'),
    ipcMain: electron.ipcMain,
    preloadPath: resolvePreloadPath(),
    rendererTarget: resolveRendererTarget(process.env),
  });

  registerActivityWatchDesktopApp({
    electronApp: electron.app,
    desktopApp,
  });

  return desktopApp;
}

if (process.env.VITEST !== 'true') {
  void installDefaultActivityWatchDesktopApp();
}

function createMainIpcParticipant(input: {
  ipcMain: EntryIpcMainLike;
  permissionChecker: ReturnType<typeof createActivityWatchPermissionChecker>;
  notificationPermissionRequester: ReturnType<
    typeof createActivityWatchNotificationPermissionRequester
  >;
  runtimeState: ReturnType<typeof createActivityWatchRuntimeStateController>;
  settingsService: ReturnType<typeof createActivityWatchSettingsService>;
  onboardingWindowController: Pick<
    ReturnType<typeof createReusableOnboardingWindowController>,
    'getWindow'
  >;
}): ActivityWatchBootstrapParticipant {
  const onboardingCompletionAction = createActivityWatchOnboardingCompletionAction({
    settingsService: input.settingsService,
    permissionChecker: input.permissionChecker,
    runtimeState: input.runtimeState,
    onboardingWindowController: input.onboardingWindowController,
  });
  const onboardingIpc = createOnboardingIpcParticipant({
    ipcMain: input.ipcMain,
    permissionChecker: input.permissionChecker,
    notificationPermissionRequester: input.notificationPermissionRequester,
    completionAction: onboardingCompletionAction,
  });
  const settingsIpc = createSettingsIpcParticipant({
    ipcMain: input.ipcMain,
    settingsService: input.settingsService,
    modelConnectionTestService: createActivityWatchModelConnectionTestService({
      modelApiKeyReader: createKeychainModelApiKeyReader({
        readPassword: () => Promise.resolve(null),
      }),
    }),
  });

  return {
    async start() {
      onboardingIpc.start();
      settingsIpc.start();
    },
    async stop() {
      onboardingIpc.stop?.();
      settingsIpc.stop?.();
    },
  };
}

function createDesktopWindowsParticipant(input: {
  runtimeState: ReturnType<typeof createActivityWatchRuntimeStateController>;
  onboardingWindowController: ReturnType<typeof createReusableOnboardingWindowController>;
  settingsWindowController: ReturnType<typeof createReusableSettingsWindowController>;
}): ActivityWatchBootstrapParticipant {
  let unsubscribe: (() => void) | undefined;

  return {
    async start() {
      if (!unsubscribe) {
        unsubscribe = input.runtimeState.subscribe((state) => {
          void revealCurrentSurface(
            state,
            input.onboardingWindowController,
            input.settingsWindowController,
          );
        });
      }

      await revealCurrentSurface(
        input.runtimeState.getState(),
        input.onboardingWindowController,
        input.settingsWindowController,
      );
    },
    async stop() {
      unsubscribe?.();
      unsubscribe = undefined;
    },
  };
}

function createDesktopAppSurface(input: {
  runtimeState: ReturnType<typeof createActivityWatchRuntimeStateController>;
  onboardingWindowController: ReturnType<typeof createReusableOnboardingWindowController>;
  settingsWindowController: ReturnType<typeof createReusableSettingsWindowController>;
}): ActivityWatchExistingAppSurface {
  return {
    reveal() {
      return revealCurrentSurface(
        input.runtimeState.getState(),
        input.onboardingWindowController,
        input.settingsWindowController,
      );
    },
  };
}

function createDatabaseLifecycleParticipant(closeDatabase: () => void): ActivityWatchBootstrapParticipant {
  return {
    start() {},
    stop() {
      closeDatabase();
    },
  };
}

function createNoopParticipant(): ActivityWatchBootstrapParticipant {
  return {
    start() {},
  };
}

async function revealCurrentSurface(
  runtimeState: ActivityWatchRuntimeState,
  onboardingWindowController: ReturnType<typeof createReusableOnboardingWindowController>,
  settingsWindowController: ReturnType<typeof createReusableSettingsWindowController>,
): Promise<void> {
  if (shouldUseOnboardingSurface(runtimeState)) {
    await onboardingWindowController.openWindow();
    return;
  }

  await settingsWindowController.openWindow();
}

function shouldUseOnboardingSurface(runtimeState: ActivityWatchRuntimeState): boolean {
  switch (runtimeState.kind) {
    case 'onboarding':
    case 'needs_permission':
    case 'needs_model_config':
      return true;
    case 'running':
    case 'paused':
    case 'degraded':
      return false;
  }
}

function withRoute(
  rendererTarget: ActivityWatchWindowRouteTarget,
  route: string,
): ActivityWatchWindowRouteTarget {
  if (rendererTarget.kind === 'url') {
    return {
      ...rendererTarget,
      route,
    };
  }

  return {
    ...rendererTarget,
    route,
  };
}

function toWindowRouteTarget(input: DesktopAppDependencies['rendererTarget']): ActivityWatchWindowRouteTarget {
  if (input.kind === 'url') {
    return {
      kind: 'url',
      url: input.url ?? 'http://127.0.0.1:5173',
    };
  }

  return {
    kind: 'file',
    htmlPath: input.htmlPath ?? resolveRendererHtmlPath(),
  };
}

function createFallbackElectronApp(): EntryAppLike {
  return {
    getLoginItemSettings: () => ({ openAtLogin: false }),
    getPath: () => '/tmp/activity-watch',
    on() {},
    quit() {},
    requestSingleInstanceLock: () => true,
    setLoginItemSettings() {},
    whenReady: async () => {},
  };
}

function createSettingsElectronAppAdapter(
  electronApp: EntryAppLike,
): Pick<App, 'getLoginItemSettings' | 'setLoginItemSettings'> {
  return {
    getLoginItemSettings: () =>
      ({
        openAtLogin: electronApp.getLoginItemSettings().openAtLogin,
      }) as ReturnType<App['getLoginItemSettings']>,
    setLoginItemSettings: (settings) => {
      electronApp.setLoginItemSettings({
        openAtLogin: settings.openAtLogin ?? false,
      });
    },
  };
}

function createFallbackIpcMain(): EntryIpcMainLike {
  return {
    handle() {},
    removeHandler() {},
  };
}

function createVolatileModelApiKeyStore() {
  let apiKey: string | null = null;

  return {
    async read() {
      return apiKey;
    },
    async write(nextApiKey: string) {
      apiKey = nextApiKey;
    },
    async delete() {
      apiKey = null;
      return true;
    },
  };
}

function resolveAppDataDir(electronApp?: EntryAppLike): string {
  return electronApp?.getPath('userData') ?? buildAppDataPaths('/tmp/activity-watch').appDataDir;
}

function resolvePreloadPath(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../preload/index.mjs');
}

function resolveRendererHtmlPath(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../renderer/index.html');
}

function resolveRendererTarget(
  env: NodeJS.ProcessEnv,
): DesktopAppDependencies['rendererTarget'] {
  const rendererUrl = env.ELECTRON_RENDERER_URL;

  if (typeof rendererUrl === 'string' && rendererUrl.length > 0) {
    return {
      kind: 'url',
      url: rendererUrl,
    };
  }

  return {
    kind: 'file',
    htmlPath: resolveRendererHtmlPath(),
  };
}
