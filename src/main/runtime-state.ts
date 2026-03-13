export const ACTIVITY_WATCH_RUNTIME_STATE_KINDS = [
  'onboarding',
  'needs_permission',
  'needs_model_config',
  'running',
  'paused',
  'degraded',
] as const;

export type ActivityWatchRuntimeStateKind =
  (typeof ACTIVITY_WATCH_RUNTIME_STATE_KINDS)[number];

export const ACTIVITY_WATCH_RUNTIME_PERMISSIONS = [
  'screen-recording',
  'accessibility',
  'notifications',
] as const;

export type ActivityWatchRuntimePermission =
  (typeof ACTIVITY_WATCH_RUNTIME_PERMISSIONS)[number];

export const ACTIVITY_WATCH_MODEL_CONFIG_KEYS = [
  'model_provider',
  'model_base_url',
  'vision_model',
  'summary_model',
  'model_api_key',
] as const;

export type ActivityWatchModelConfigKey =
  (typeof ACTIVITY_WATCH_MODEL_CONFIG_KEYS)[number];

export const ACTIVITY_WATCH_RUNTIME_DEGRADED_REASONS = [
  'analysis-backlog',
  'analysis-failures',
  'capture-failures',
  'summary-failures',
] as const;

export type ActivityWatchRuntimeDegradedReason =
  (typeof ACTIVITY_WATCH_RUNTIME_DEGRADED_REASONS)[number];

export type ActivityWatchOnboardingState = {
  kind: 'onboarding';
};

export type ActivityWatchNeedsPermissionState = {
  kind: 'needs_permission';
  missingPermissions: ActivityWatchRuntimePermission[];
};

export type ActivityWatchNeedsModelConfigState = {
  kind: 'needs_model_config';
  missingKeys: ActivityWatchModelConfigKey[];
};

export type ActivityWatchRunningState = {
  kind: 'running';
};

export type ActivityWatchPausedState = {
  kind: 'paused';
  resumeAt: Date;
};

export type ActivityWatchDegradedState = {
  kind: 'degraded';
  reason: ActivityWatchRuntimeDegradedReason;
};

export type ActivityWatchRuntimeState =
  | ActivityWatchOnboardingState
  | ActivityWatchNeedsPermissionState
  | ActivityWatchNeedsModelConfigState
  | ActivityWatchRunningState
  | ActivityWatchPausedState
  | ActivityWatchDegradedState;
