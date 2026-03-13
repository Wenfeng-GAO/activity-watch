import { createDefaultSettings } from '../lib/domain/config.js';
import {
  ACTIVITY_WATCH_ONBOARDING_STEPS,
  type ActivityWatchOnboardingModelConfig,
  type ActivityWatchOnboardingModelField,
  type ActivityWatchPermissionSnapshot,
  type ActivityWatchOnboardingReviewSettings,
  type ActivityWatchOnboardingStep,
} from '../shared/onboarding.js';

export type ActivityWatchOnboardingNavigationAction =
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'go-to'; step: ActivityWatchOnboardingStep };

export type ActivityWatchOnboardingModelValidation = Record<
  ActivityWatchOnboardingModelField,
  'ready' | 'required'
>;

export type ActivityWatchOnboardingCompletionReadiness = {
  status: 'ready' | 'blocked';
  missingPermissions: Array<keyof ActivityWatchPermissionSnapshot>;
  missingModelFields: ActivityWatchOnboardingModelField[];
};

export function createDefaultOnboardingStep(): ActivityWatchOnboardingStep {
  return ACTIVITY_WATCH_ONBOARDING_STEPS[0];
}

export function createDefaultOnboardingModelConfig(): ActivityWatchOnboardingModelConfig {
  const defaults = createDefaultSettings();

  return {
    modelBaseUrl: defaults.modelBaseUrl,
    visionModel: defaults.visionModel,
    summaryModel: defaults.summaryModel,
    modelApiKey: '',
  };
}

export function createDefaultOnboardingReviewSettings(): ActivityWatchOnboardingReviewSettings {
  const defaults = createDefaultSettings();

  return {
    captureIntervalMinutes: defaults.captureIntervalMinutes,
    summaryGenerateTime: defaults.summaryGenerateTime,
    screenshotRetentionDays: defaults.screenshotRetentionDays,
    excludedApps: defaults.excludedApps,
    launchAtLogin: defaults.launchAtLogin,
  };
}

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

export function getNextOnboardingStep(
  currentStep: ActivityWatchOnboardingStep,
): ActivityWatchOnboardingStep {
  return getStepAtOffset(currentStep, 1);
}

export function getPreviousOnboardingStep(
  currentStep: ActivityWatchOnboardingStep,
): ActivityWatchOnboardingStep {
  return getStepAtOffset(currentStep, -1);
}

export function reduceOnboardingStep(
  currentStep: ActivityWatchOnboardingStep,
  action: ActivityWatchOnboardingNavigationAction,
): ActivityWatchOnboardingStep {
  switch (action.type) {
    case 'next':
      return getNextOnboardingStep(currentStep);
    case 'previous':
      return getPreviousOnboardingStep(currentStep);
    case 'go-to':
      return action.step;
  }
}

function getStepAtOffset(
  currentStep: ActivityWatchOnboardingStep,
  offset: -1 | 1,
): ActivityWatchOnboardingStep {
  const currentIndex = ACTIVITY_WATCH_ONBOARDING_STEPS.indexOf(currentStep);
  const nextIndex = Math.min(
    ACTIVITY_WATCH_ONBOARDING_STEPS.length - 1,
    Math.max(0, currentIndex + offset),
  );

  return ACTIVITY_WATCH_ONBOARDING_STEPS[nextIndex];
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
