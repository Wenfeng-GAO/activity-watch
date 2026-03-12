import { contextBridge, ipcRenderer } from 'electron';

import type { AppSettings } from '../lib/domain/config.js';

export const SETTINGS_IPC_CHANNELS = {
  load: 'settings:load',
  save: 'settings:save',
} as const;

export const ACTION_IPC_CHANNELS = {
  captureNow: 'action:capture-now',
  generateSummary: 'action:generate-summary',
  pause: 'action:pause',
  resume: 'action:resume',
} as const;

export type ActivityWatchSettingsApi = {
  load(): Promise<AppSettings>;
  save(settings: AppSettings): Promise<AppSettings>;
};

export type ActivityWatchPauseAction =
  | '30-minutes'
  | '1-hour'
  | 'until-end-of-day';

export type ActivityWatchActionsApi = {
  captureNow(): Promise<void>;
  generateSummary(): Promise<void>;
  pause(mode: ActivityWatchPauseAction): Promise<void>;
  resume(): Promise<void>;
};

export type ActivityWatchApi = {
  settings: ActivityWatchSettingsApi;
  actions: ActivityWatchActionsApi;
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
    actions: {
      async captureNow() {
        await invokeActionBridge(invoke, ACTION_IPC_CHANNELS.captureNow);
      },
      async generateSummary() {
        await invokeActionBridge(invoke, ACTION_IPC_CHANNELS.generateSummary);
      },
      async pause(mode) {
        await invokeActionBridge(invoke, ACTION_IPC_CHANNELS.pause, { mode });
      },
      async resume() {
        await invokeActionBridge(invoke, ACTION_IPC_CHANNELS.resume);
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

async function invokeActionBridge(
  invoke: InvokeBridge | undefined,
  channel: string,
  payload?: { mode: ActivityWatchPauseAction },
): Promise<void> {
  if (!invoke) {
    throw new Error('ActivityWatch preload invoke bridge is unavailable');
  }

  if (payload === undefined) {
    await invoke(channel);
    return;
  }

  await invoke(channel, payload);
}

installActivityWatchApi();
