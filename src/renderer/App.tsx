import { useEffect, useReducer, useState } from 'react';

import { createDefaultSettings, type AppSettings } from '../lib/domain/config';
import type {
  ActivityWatchOnboardingCompletionInput,
  ActivityWatchOnboardingModelConfig,
  ActivityWatchPermissionSnapshot,
  ActivityWatchOnboardingReviewSettings,
} from '../shared/onboarding.js';
import type {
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
  type SettingsFormField,
  type SettingsFormState,
} from './pages/SettingsPage';

const appName = 'Activity Watch';

type RendererSettingsApi = {
  load(): Promise<ActivityWatchSettingsViewModel>;
  save(input: ActivityWatchSettingsSaveInput): Promise<ActivityWatchSettingsViewModel>;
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
  const [isSaving, setIsSaving] = useState(false);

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
    setStatusMessage(undefined);
  }

  async function handleSave() {
    const settingsApi = getSettingsApi();

    if (!settingsApi) {
      setStatusMessage('Settings API unavailable.');
      return;
    }

    setIsSaving(true);

    try {
      const savedFormState = await saveSettingsFormState(settingsApi, formState);
      setFormState(savedFormState);
      setStatusMessage('Saved settings.');
    } catch {
      setStatusMessage('Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SettingsPage
      appName={appName}
      formState={formState}
      isSaving={isSaving}
      statusMessage={statusMessage}
      onFieldChange={handleFieldChange}
      onSave={handleSave}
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
