export type AppSettings = {
  captureIntervalMinutes: number;
  screenshotRetentionDays: number;
  summaryGenerateTime: string;
  excludedApps: string[];
};

const DEFAULT_SETTINGS: AppSettings = {
  captureIntervalMinutes: 10,
  screenshotRetentionDays: 7,
  summaryGenerateTime: '21:30',
  excludedApps: [],
};

export function createDefaultSettings(): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    excludedApps: [...DEFAULT_SETTINGS.excludedApps],
  };
}
