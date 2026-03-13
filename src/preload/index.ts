import { contextBridge, ipcRenderer } from 'electron';

import {
  ACTION_IPC_CHANNELS,
  SETTINGS_IPC_CHANNELS,
  type ActivityWatchPauseAction,
} from '../shared/ipc.js';
import type {
  ActivityWatchSettingsSaveInput,
  ActivityWatchSettingsViewModel,
} from '../shared/settings.js';

export type ActivityWatchSettingsApi = {
  load(): Promise<ActivityWatchSettingsViewModel>;
  save(input: ActivityWatchSettingsSaveInput): Promise<ActivityWatchSettingsViewModel>;
};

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

export { ACTION_IPC_CHANNELS, SETTINGS_IPC_CHANNELS };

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
      save(input) {
        return invokeSettingsBridge(invoke, SETTINGS_IPC_CHANNELS.save, input);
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
  payload?: ActivityWatchSettingsSaveInput,
): Promise<ActivityWatchSettingsViewModel> {
  if (!invoke) {
    throw new Error('ActivityWatch preload invoke bridge is unavailable');
  }

  if (payload === undefined) {
    return (await invoke(channel)) as ActivityWatchSettingsViewModel;
  }

  return (await invoke(channel, payload)) as ActivityWatchSettingsViewModel;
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
