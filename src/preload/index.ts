import { contextBridge, ipcRenderer } from 'electron';

import {
  ACTION_IPC_CHANNELS,
  ONBOARDING_IPC_CHANNELS,
  SETTINGS_IPC_CHANNELS,
  type ActivityWatchPauseAction,
} from '../shared/ipc.js';
import type {
  ActivityWatchOnboardingCompletionInput,
  ActivityWatchOnboardingPermissionStatus,
  ActivityWatchPermissionSnapshot,
} from '../shared/onboarding.js';
import type {
  ActivityWatchModelConnectionTestInput,
  ActivityWatchModelConnectionTestResult,
  ActivityWatchSettingsSaveInput,
  ActivityWatchSettingsViewModel,
} from '../shared/settings.js';

export type ActivityWatchSettingsApi = {
  load(): Promise<ActivityWatchSettingsViewModel>;
  save(input: ActivityWatchSettingsSaveInput): Promise<ActivityWatchSettingsViewModel>;
  testConnection(
    input: ActivityWatchModelConnectionTestInput,
  ): Promise<ActivityWatchModelConnectionTestResult>;
};

export type ActivityWatchActionsApi = {
  captureNow(): Promise<void>;
  generateSummary(): Promise<void>;
  deleteTodayData(): Promise<void>;
  openSummariesFolder(): Promise<void>;
  openDataDirectory(): Promise<void>;
  pause(mode: ActivityWatchPauseAction): Promise<void>;
  resume(): Promise<void>;
};

export type ActivityWatchOnboardingApi = {
  checkPermissions(): Promise<ActivityWatchPermissionSnapshot>;
  requestNotificationPermission(): Promise<ActivityWatchOnboardingPermissionStatus>;
  testConnection(
    input: ActivityWatchModelConnectionTestInput,
  ): Promise<ActivityWatchModelConnectionTestResult>;
  complete(input: ActivityWatchOnboardingCompletionInput): Promise<void>;
};

export type ActivityWatchApi = {
  settings: ActivityWatchSettingsApi;
  actions: ActivityWatchActionsApi;
  onboarding: ActivityWatchOnboardingApi;
};

export { ACTION_IPC_CHANNELS, ONBOARDING_IPC_CHANNELS, SETTINGS_IPC_CHANNELS };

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
        return invokeSettingsViewModelBridge(invoke, SETTINGS_IPC_CHANNELS.load);
      },
      save(input) {
        return invokeSettingsViewModelBridge(
          invoke,
          SETTINGS_IPC_CHANNELS.save,
          input,
        );
      },
      testConnection(input) {
        return invokeSettingsConnectionTestBridge(
          invoke,
          SETTINGS_IPC_CHANNELS.testConnection,
          input,
        );
      },
    },
    actions: {
      async captureNow() {
        await invokeActionBridge(invoke, ACTION_IPC_CHANNELS.captureNow);
      },
      async generateSummary() {
        await invokeActionBridge(invoke, ACTION_IPC_CHANNELS.generateSummary);
      },
      async deleteTodayData() {
        await invokeActionBridge(invoke, ACTION_IPC_CHANNELS.deleteTodayData);
      },
      async openSummariesFolder() {
        await invokeActionBridge(
          invoke,
          ACTION_IPC_CHANNELS.openSummariesFolder,
        );
      },
      async openDataDirectory() {
        await invokeActionBridge(
          invoke,
          ACTION_IPC_CHANNELS.openDataDirectory,
        );
      },
      async pause(mode) {
        await invokeActionBridge(invoke, ACTION_IPC_CHANNELS.pause, { mode });
      },
      async resume() {
        await invokeActionBridge(invoke, ACTION_IPC_CHANNELS.resume);
      },
    },
    onboarding: {
      checkPermissions() {
        return invokeOnboardingBridge<undefined, ActivityWatchPermissionSnapshot>(
          invoke,
          ONBOARDING_IPC_CHANNELS.checkPermissions,
        );
      },
      requestNotificationPermission() {
        return invokeOnboardingBridge<
          undefined,
          ActivityWatchOnboardingPermissionStatus
        >(invoke, ONBOARDING_IPC_CHANNELS.requestNotificationPermission);
      },
      testConnection(input) {
        return invokeOnboardingBridge<
          ActivityWatchModelConnectionTestInput,
          ActivityWatchModelConnectionTestResult
        >(invoke, ONBOARDING_IPC_CHANNELS.testConnection, input);
      },
      async complete(input) {
        await invokeOnboardingBridge<ActivityWatchOnboardingCompletionInput, unknown>(
          invoke,
          ONBOARDING_IPC_CHANNELS.complete,
          input,
        );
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

async function invokeSettingsViewModelBridge(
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

async function invokeSettingsConnectionTestBridge(
  invoke: InvokeBridge | undefined,
  channel: string,
  payload: ActivityWatchModelConnectionTestInput,
): Promise<ActivityWatchModelConnectionTestResult> {
  if (!invoke) {
    throw new Error('ActivityWatch preload invoke bridge is unavailable');
  }

  return (await invoke(channel, payload)) as ActivityWatchModelConnectionTestResult;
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

async function invokeOnboardingBridge<TInput, TResult>(
  invoke: InvokeBridge | undefined,
  channel: string,
  payload?: TInput,
): Promise<TResult> {
  if (!invoke) {
    throw new Error('ActivityWatch preload invoke bridge is unavailable');
  }

  if (payload === undefined) {
    return (await invoke(channel)) as TResult;
  }

  return (await invoke(channel, payload)) as TResult;
}

installActivityWatchApi();
