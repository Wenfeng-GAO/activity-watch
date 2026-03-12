import { contextBridge, ipcRenderer } from 'electron';

import type { AppSettings } from '../lib/domain/config.js';

export const SETTINGS_IPC_CHANNELS = {
  load: 'settings:load',
  save: 'settings:save',
} as const;

export type ActivityWatchSettingsApi = {
  load(): Promise<AppSettings>;
  save(settings: AppSettings): Promise<AppSettings>;
};

export type ActivityWatchApi = {
  settings: ActivityWatchSettingsApi;
};

type ExposeInMainWorld = (apiKey: 'activityWatch', api: ActivityWatchApi) => void;
type InvokeBridge = (channel: string, payload?: unknown) => Promise<unknown>;

export type ActivityWatchPreloadDependencies = {
  exposeInMainWorld?: ExposeInMainWorld;
  invoke?: InvokeBridge;
};

declare global {
  var activityWatch: ActivityWatchApi | undefined;
}

const defaultExposeInMainWorld =
  typeof contextBridge?.exposeInMainWorld === 'function'
    ? contextBridge.exposeInMainWorld.bind(contextBridge)
    : undefined;

const defaultInvoke =
  typeof ipcRenderer?.invoke === 'function'
    ? ipcRenderer.invoke.bind(ipcRenderer)
    : undefined;

export function createActivityWatchApi(
  dependencies: Pick<ActivityWatchPreloadDependencies, 'invoke'> = {},
): ActivityWatchApi {
  const invoke = dependencies.invoke ?? defaultInvoke;

  return {
    settings: {
      load() {
        return invokeSettingsBridge(invoke, SETTINGS_IPC_CHANNELS.load);
      },
      save(settings) {
        return invokeSettingsBridge(invoke, SETTINGS_IPC_CHANNELS.save, settings);
      },
    },
  };
}

export function installActivityWatchApi(
  target: typeof globalThis = globalThis,
  dependencies: ActivityWatchPreloadDependencies = {},
): ActivityWatchApi {
  const api = createActivityWatchApi({ invoke: dependencies.invoke });
  const exposeInMainWorld =
    dependencies.exposeInMainWorld ?? defaultExposeInMainWorld;

  target.activityWatch = api;
  exposeInMainWorld?.('activityWatch', api);

  return api;
}

async function invokeSettingsBridge(
  invoke: InvokeBridge | undefined,
  channel: string,
  payload?: AppSettings,
): Promise<AppSettings> {
  if (!invoke) {
    throw new Error('ActivityWatch preload invoke bridge is unavailable');
  }

  if (payload === undefined) {
    return (await invoke(channel)) as AppSettings;
  }

  return (await invoke(channel, payload)) as AppSettings;
}

installActivityWatchApi();
