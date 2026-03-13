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

export type ActivityWatchOnboardingCompletionInput =
  ActivityWatchSettingsSaveInput;
