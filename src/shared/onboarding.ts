import type { ActivityWatchSettingsSaveInput } from './settings.js';

export const ACTIVITY_WATCH_ONBOARDING_STEPS = [
  'welcome',
  'permissions',
  'model',
  'review',
] as const;

export type ActivityWatchOnboardingStep =
  (typeof ACTIVITY_WATCH_ONBOARDING_STEPS)[number];

export const ACTIVITY_WATCH_ONBOARDING_PERMISSION_STATUSES = [
  'not-determined',
  'granted',
  'denied',
] as const;

export type ActivityWatchOnboardingPermissionStatus =
  (typeof ACTIVITY_WATCH_ONBOARDING_PERMISSION_STATUSES)[number];

export type ActivityWatchPermissionSnapshot = {
  screenRecording: ActivityWatchOnboardingPermissionStatus;
  notifications: ActivityWatchOnboardingPermissionStatus;
};

export type ActivityWatchOnboardingModelConfig = Pick<
  ActivityWatchSettingsSaveInput['settings'],
  'modelBaseUrl' | 'visionModel' | 'summaryModel'
> & {
  modelApiKey: string;
};

export type ActivityWatchOnboardingReviewSettings = Pick<
  ActivityWatchSettingsSaveInput['settings'],
  | 'captureIntervalMinutes'
  | 'summaryGenerateTime'
  | 'screenshotRetentionDays'
  | 'excludedApps'
  | 'launchAtLogin'
>;

export const ACTIVITY_WATCH_ONBOARDING_MODEL_FIELDS = [
  'modelBaseUrl',
  'visionModel',
  'summaryModel',
  'modelApiKey',
] as const;

export type ActivityWatchOnboardingModelField =
  (typeof ACTIVITY_WATCH_ONBOARDING_MODEL_FIELDS)[number];

export type ActivityWatchOnboardingCompletionInput =
  ActivityWatchSettingsSaveInput;

export type ActivityWatchOnboardingModelValidation = Record<
  ActivityWatchOnboardingModelField,
  'ready' | 'required'
>;

export type ActivityWatchOnboardingCompletionReadiness = {
  status: 'ready' | 'blocked';
  missingPermissions: Array<keyof ActivityWatchPermissionSnapshot>;
  missingModelFields: ActivityWatchOnboardingModelField[];
};

export function getOnboardingModelValidation(
  modelConfig: ActivityWatchOnboardingModelConfig,
): ActivityWatchOnboardingModelValidation {
  return {
    modelBaseUrl: resolveFieldValidation(modelConfig.modelBaseUrl),
    visionModel: resolveFieldValidation(modelConfig.visionModel),
    summaryModel: resolveFieldValidation(modelConfig.summaryModel),
    modelApiKey: resolveFieldValidation(modelConfig.modelApiKey),
  };
}

export function getOnboardingCompletionReadiness(
  permissionSnapshot: ActivityWatchPermissionSnapshot,
  modelConfig: ActivityWatchOnboardingModelConfig,
): ActivityWatchOnboardingCompletionReadiness {
  const missingPermissions = getMissingPermissions(permissionSnapshot);
  const missingModelFields = (
    Object.entries(getOnboardingModelValidation(modelConfig)) as Array<
      [ActivityWatchOnboardingModelField, 'ready' | 'required']
    >
  ).flatMap(([field, validationState]) =>
    validationState === 'required' ? [field] : [],
  );

  return {
    status:
      missingPermissions.length === 0 && missingModelFields.length === 0
        ? 'ready'
        : 'blocked',
    missingPermissions,
    missingModelFields,
  };
}

function resolveFieldValidation(value: string): 'ready' | 'required' {
  return value.trim() ? 'ready' : 'required';
}

function getMissingPermissions(
  permissionSnapshot: ActivityWatchPermissionSnapshot,
): Array<keyof ActivityWatchPermissionSnapshot> {
  return (
    Object.entries(permissionSnapshot) as Array<
      [
        keyof ActivityWatchPermissionSnapshot,
        ActivityWatchPermissionSnapshot[keyof ActivityWatchPermissionSnapshot],
      ]
    >
  ).flatMap(([permission, status]) => (status === 'granted' ? [] : [permission]));
}
