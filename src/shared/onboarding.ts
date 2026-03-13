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
