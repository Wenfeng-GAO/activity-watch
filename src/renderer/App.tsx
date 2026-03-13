import { useEffect, useReducer, useState } from 'react';

import { createDefaultSettings, type AppSettings } from '../lib/domain/config';
import type {
  ActivityWatchOnboardingCompletionInput,
  ActivityWatchOnboardingModelConfig,
  ActivityWatchPermissionSnapshot,
  ActivityWatchOnboardingReviewSettings,
} from '../shared/onboarding.js';
import type {
  ActivityWatchModelConnectionTestInput,
  ActivityWatchModelConnectionTestResult,
  ActivityWatchSettingsSaveInput,
  ActivityWatchSettingsViewModel,
} from '../shared/settings.js';
import {
  createDefaultOnboardingModelConfig,
  createDefaultOnboardingReviewSettings,
  createDefaultOnboardingStep,
  reduceOnboardingStep,
} from './onboarding.js';
import { OnboardingPage } from './pages/OnboardingPage';
import {
  SettingsPage,
  type SettingsConnectionStatus,
  type SettingsFormField,
  type SettingsFormState,
  type SettingsSaveStatus,
} from './pages/SettingsPage';

const appName = 'Activity Watch';

type RendererSettingsApi = {
  load(): Promise<ActivityWatchSettingsViewModel>;
  save(input: ActivityWatchSettingsSaveInput): Promise<ActivityWatchSettingsViewModel>;
  testConnection(
    input: ActivityWatchModelConnectionTestInput,
  ): Promise<ActivityWatchModelConnectionTestResult>;
};

type RendererOnboardingApi = {
  checkPermissions(): Promise<ActivityWatchPermissionSnapshot>;
  complete(input: ActivityWatchOnboardingCompletionInput): Promise<void>;
};

type RendererGlobal = typeof globalThis & {
  activityWatch?: {
    settings?: RendererSettingsApi;
    onboarding?: RendererOnboardingApi;
  };
};

export function createDefaultSettingsFormState(): SettingsFormState {
  return toSettingsFormState({
    settings: createDefaultSettings(),
    hasModelApiKey: false,
  });
}

export function toSettingsFormState(
  viewModel: ActivityWatchSettingsViewModel,
): SettingsFormState {
  const { settings, hasModelApiKey } = viewModel;

  return {
    captureIntervalMinutes: String(settings.captureIntervalMinutes),
    screenshotRetentionDays: String(settings.screenshotRetentionDays),
    summaryGenerateTime: settings.summaryGenerateTime,
    excludedApps: settings.excludedApps.join('\n'),
    modelProvider: settings.modelProvider,
    modelBaseUrl: settings.modelBaseUrl,
    visionModel: settings.visionModel,
    summaryModel: settings.summaryModel,
    hasModelApiKey,
    launchAtLogin: settings.launchAtLogin,
  };
}

export function toAppSettings(formState: SettingsFormState): AppSettings {
  const defaults = createDefaultSettings();

  return {
    captureIntervalMinutes: parseNumberField(
      formState.captureIntervalMinutes,
      defaults.captureIntervalMinutes,
    ),
    screenshotRetentionDays: parseNumberField(
      formState.screenshotRetentionDays,
      defaults.screenshotRetentionDays,
    ),
    summaryGenerateTime:
      formState.summaryGenerateTime || defaults.summaryGenerateTime,
    excludedApps: parseExcludedApps(formState.excludedApps),
    modelProvider: parseModelProviderField(
      formState.modelProvider,
      defaults.modelProvider,
    ),
    modelBaseUrl: formState.modelBaseUrl || defaults.modelBaseUrl,
    visionModel: formState.visionModel || defaults.visionModel,
    summaryModel: formState.summaryModel || defaults.summaryModel,
    launchAtLogin: formState.launchAtLogin,
  };
}

export async function loadSettingsFormState(
  settingsApi: RendererSettingsApi,
): Promise<SettingsFormState> {
  return toSettingsFormState(await settingsApi.load());
}

export async function saveSettingsFormState(
  settingsApi: RendererSettingsApi,
  formState: SettingsFormState,
): Promise<SettingsFormState> {
  return toSettingsFormState(
    await settingsApi.save({
      settings: toAppSettings(formState),
    }),
  );
}

export async function persistSettingsFormState(
  settingsApi: RendererSettingsApi,
  formState: SettingsFormState,
): Promise<
  | {
      formState: SettingsFormState;
      saveStatus: SettingsSaveStatus;
    }
  | {
      saveStatus: SettingsSaveStatus;
    }
> {
  try {
    return {
      formState: await saveSettingsFormState(settingsApi, formState),
      saveStatus: createSettingsSaveStatus('success', 'Settings saved.'),
    };
  } catch {
    return {
      saveStatus: createSettingsSaveStatus(
        'failure',
        'Failed to save settings.',
      ),
    };
  }
}

export async function testSettingsConnection(
  settingsApi: Pick<RendererSettingsApi, 'testConnection'>,
  formState: SettingsFormState,
): Promise<SettingsConnectionStatus> {
  try {
    const result = await settingsApi.testConnection({
      settings: toAppSettings(formState),
    });

    if (result.status === 'connected') {
      return {
        status: 'success',
        message: result.message,
        details: 'You can use this configuration for AI features.',
      };
    }

    return {
      status: 'failure',
      message: result.message,
      details:
        result.details ?? 'Update the configuration before relying on AI features.',
    };
  } catch {
    return {
      status: 'failure',
      message: 'Failed to test model connection.',
      details: 'Try again after checking the provider settings and API key.',
    };
  }
}

export async function loadOnboardingPermissionSnapshot(
  onboardingApi: RendererOnboardingApi,
): Promise<ActivityWatchPermissionSnapshot> {
  return onboardingApi.checkPermissions();
}

export async function completeOnboarding(
  onboardingApi: RendererOnboardingApi,
  modelConfig: ActivityWatchOnboardingModelConfig,
  reviewSettings: ActivityWatchOnboardingReviewSettings,
): Promise<void> {
  await onboardingApi.complete(
    createOnboardingCompletionInput(modelConfig, reviewSettings),
  );
}

export function App() {
  const rendererSurface = resolveRendererSurfaceFromHash(
    globalThis.location?.hash ?? '',
  );

  if (rendererSurface === 'onboarding') {
    return <OnboardingApp />;
  }

  return <SettingsApp />;
}

export function resolveRendererSurfaceFromHash(hash: string) {
  return hash.startsWith('#/onboarding') ? 'onboarding' : 'settings';
}

function OnboardingApp() {
  const [currentStep, dispatchStep] = useReducer(
    reduceOnboardingStep,
    undefined,
    createDefaultOnboardingStep,
  );
  const [permissionSnapshot, setPermissionSnapshot] =
    useState<ActivityWatchPermissionSnapshot>(DEFAULT_PERMISSION_SNAPSHOT);
  const [modelConfig, setModelConfig] = useState<ActivityWatchOnboardingModelConfig>(
    createDefaultOnboardingModelConfig,
  );
  const [reviewSettings] = useState(createDefaultOnboardingReviewSettings);

  useEffect(() => {
    let isActive = true;

    void refreshOnboardingPermissionSnapshot((snapshot) => {
      if (!isActive) {
        return;
      }

      setPermissionSnapshot(snapshot);
    });

    return () => {
      isActive = false;
    };
  }, []);

  async function handleComplete() {
    const onboardingApi = getOnboardingApi();

    if (!onboardingApi) {
      return;
    }

    try {
      await completeOnboarding(onboardingApi, modelConfig, reviewSettings);
    } catch {
      return;
    }
  }

  return (
    <OnboardingPage
      currentStep={currentStep}
      onNextStep={() => dispatchStep({ type: 'next' })}
      onPreviousStep={() => dispatchStep({ type: 'previous' })}
      onRecheckPermissions={() => {
        void refreshOnboardingPermissionSnapshot(setPermissionSnapshot);
      }}
      permissionSnapshot={permissionSnapshot}
      modelConfig={modelConfig}
      reviewSettings={reviewSettings}
      onModelConfigChange={(field, value) => {
        setModelConfig((currentModelConfig) => ({
          ...currentModelConfig,
          [field]: value,
        }));
      }}
      onComplete={() => {
        void handleComplete();
      }}
    />
  );
}

function SettingsApp() {
  const [formState, setFormState] = useState<SettingsFormState>(
    createDefaultSettingsFormState,
  );
  const [statusMessage, setStatusMessage] = useState<string>();
  const [saveStatus, setSaveStatus] = useState<SettingsSaveStatus>({
    status: 'idle',
  });
  const [connectionStatus, setConnectionStatus] = useState<SettingsConnectionStatus>({
    status: 'idle',
  });

  useEffect(() => {
    const settingsApi = getSettingsApi();

    if (!settingsApi) {
      setStatusMessage('Settings API unavailable.');
      return;
    }

    let isActive = true;

    void loadSettingsFormState(settingsApi)
      .then((loadedFormState) => {
        if (!isActive) {
          return;
        }

        setFormState(loadedFormState);
        setStatusMessage(undefined);
      })
      .catch(() => {
        if (!isActive) {
          return;
        }

        setStatusMessage('Failed to load settings.');
      });

    return () => {
      isActive = false;
    };
  }, []);

  function handleFieldChange(
    field: SettingsFormField,
    value: SettingsFormState[SettingsFormField],
  ) {
    setFormState((currentFormState) => ({
      ...currentFormState,
      [field]: value,
    } as SettingsFormState));
    setSaveStatus({ status: 'idle' });
    setConnectionStatus({ status: 'idle' });
  }

  async function handleSave() {
    const settingsApi = getSettingsApi();

    if (!settingsApi) {
      setSaveStatus(
        createSettingsSaveStatus('failure', 'Settings API unavailable.'),
      );
      return;
    }

    setSaveStatus(createSettingsSaveStatus('saving', 'Saving settings...'));

    const result = await persistSettingsFormState(settingsApi, formState);

    if ('formState' in result) {
      setFormState(result.formState);
    }

    setSaveStatus(result.saveStatus);
  }

  async function handleTestConnection() {
    const settingsApi = getSettingsApi();

    if (!settingsApi) {
      setConnectionStatus({
        status: 'failure',
        message: 'Settings API unavailable.',
      });
      return;
    }

    setConnectionStatus({
      status: 'testing',
      message: 'Testing model connection...',
    });
    setConnectionStatus(await testSettingsConnection(settingsApi, formState));
  }

  return (
    <SettingsPage
      appName={appName}
      formState={formState}
      statusMessage={statusMessage}
      saveStatus={saveStatus}
      connectionStatus={connectionStatus}
      onFieldChange={handleFieldChange}
      onSave={handleSave}
      onTestConnection={handleTestConnection}
    />
  );
}

function getSettingsApi(): RendererSettingsApi | undefined {
  return (globalThis as RendererGlobal).activityWatch?.settings;
}

function getOnboardingApi(): RendererOnboardingApi | undefined {
  return (globalThis as RendererGlobal).activityWatch?.onboarding;
}

function createOnboardingCompletionInput(
  modelConfig: ActivityWatchOnboardingModelConfig,
  reviewSettings: ActivityWatchOnboardingReviewSettings,
): ActivityWatchOnboardingCompletionInput {
  const defaults = createDefaultSettings();

  return {
    settings: {
      ...defaults,
      ...reviewSettings,
      modelBaseUrl: modelConfig.modelBaseUrl,
      visionModel: modelConfig.visionModel,
      summaryModel: modelConfig.summaryModel,
    },
    modelApiKey: modelConfig.modelApiKey,
  };
}

function parseNumberField(value: string, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseExcludedApps(value: string): string[] {
  return value
    .split(/\r?\n/u)
    .map((app) => app.trim())
    .filter((app) => app.length > 0);
}

function parseModelProviderField(
  value: string,
  fallback: AppSettings['modelProvider'],
): AppSettings['modelProvider'] {
  return value === 'openai-compatible' ? value : fallback;
}

function createSettingsSaveStatus(
  status: Exclude<SettingsSaveStatus['status'], 'idle'>,
  message: string,
): SettingsSaveStatus {
  return {
    status,
    message,
  };
}

async function refreshOnboardingPermissionSnapshot(
  setPermissionSnapshot: (snapshot: ActivityWatchPermissionSnapshot) => void,
) {
  const onboardingApi = getOnboardingApi();

  if (!onboardingApi) {
    return;
  }

  try {
    setPermissionSnapshot(await loadOnboardingPermissionSnapshot(onboardingApi));
  } catch {
    setPermissionSnapshot(DEFAULT_PERMISSION_SNAPSHOT);
  }
}

const DEFAULT_PERMISSION_SNAPSHOT: ActivityWatchPermissionSnapshot = {
  screenRecording: 'not-determined',
  notifications: 'not-determined',
};
