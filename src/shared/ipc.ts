export const SETTINGS_IPC_CHANNELS = {
  load: 'settings:load',
  save: 'settings:save',
  testConnection: 'settings:test-connection',
} as const;

export const ONBOARDING_IPC_CHANNELS = {
  checkPermissions: 'onboarding:check-permissions',
  requestNotificationPermission: 'onboarding:request-notification-permission',
  testConnection: 'onboarding:test-connection',
  complete: 'onboarding:complete',
} as const;

export const ACTIVITY_WATCH_PAUSE_ACTIONS = [
  '30-minutes',
  '1-hour',
  'until-end-of-day',
] as const;

export type ActivityWatchPauseAction =
  (typeof ACTIVITY_WATCH_PAUSE_ACTIONS)[number];

export const ACTION_IPC_CHANNELS = {
  captureNow: 'action:capture-now',
  generateSummary: 'action:generate-summary',
  deleteTodayData: 'action:delete-today-data',
  openSummariesFolder: 'action:open-summaries-folder',
  openDataDirectory: 'action:open-data-directory',
  pause: 'action:pause',
  resume: 'action:resume',
} as const;
