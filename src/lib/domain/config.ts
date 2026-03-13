export const APP_MODEL_PROVIDERS = ['openai-compatible'] as const;

export type AppModelProvider = (typeof APP_MODEL_PROVIDERS)[number];

export type AppSettings = {
  captureIntervalMinutes: number;
  screenshotRetentionDays: number;
  summaryGenerateTime: string;
  excludedApps: string[];
  modelProvider: AppModelProvider;
  modelBaseUrl: string;
  visionModel: string;
  summaryModel: string;
  launchAtLogin: boolean;
};

export type SerializedAppSettings = {
  [Key in keyof AppSettings]: string;
};

const DEFAULT_SETTINGS: AppSettings = {
  captureIntervalMinutes: 10,
  screenshotRetentionDays: 7,
  summaryGenerateTime: '21:30',
  excludedApps: [
    '1Password',
    'Messages',
    'Keychain Access',
    'System Settings',
  ],
  modelProvider: 'openai-compatible',
  modelBaseUrl: 'https://api.openai.com/v1',
  visionModel: 'gpt-4.1-mini',
  summaryModel: 'gpt-4.1-mini',
  launchAtLogin: false,
};

export function createDefaultSettings(): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    excludedApps: [...DEFAULT_SETTINGS.excludedApps],
  };
}

export function serializeAppSettings(
  settings: AppSettings,
): SerializedAppSettings {
  return {
    captureIntervalMinutes: String(settings.captureIntervalMinutes),
    screenshotRetentionDays: String(settings.screenshotRetentionDays),
    summaryGenerateTime: settings.summaryGenerateTime,
    excludedApps: JSON.stringify(settings.excludedApps),
    modelProvider: settings.modelProvider,
    modelBaseUrl: settings.modelBaseUrl,
    visionModel: settings.visionModel,
    summaryModel: settings.summaryModel,
    launchAtLogin: String(settings.launchAtLogin),
  };
}

export function deserializeAppSettings(
  settings: Partial<SerializedAppSettings>,
): AppSettings {
  const defaults = createDefaultSettings();

  return {
    captureIntervalMinutes: parseNumberSetting(
      settings.captureIntervalMinutes,
      defaults.captureIntervalMinutes,
    ),
    screenshotRetentionDays: parseNumberSetting(
      settings.screenshotRetentionDays,
      defaults.screenshotRetentionDays,
    ),
    summaryGenerateTime:
      settings.summaryGenerateTime ?? defaults.summaryGenerateTime,
    excludedApps: parseStringArraySetting(
      settings.excludedApps,
      defaults.excludedApps,
    ),
    modelProvider: parseModelProviderSetting(
      settings.modelProvider,
      defaults.modelProvider,
    ),
    modelBaseUrl: parseStringSetting(
      settings.modelBaseUrl,
      defaults.modelBaseUrl,
    ),
    visionModel: parseStringSetting(
      settings.visionModel,
      defaults.visionModel,
    ),
    summaryModel: parseStringSetting(
      settings.summaryModel,
      defaults.summaryModel,
    ),
    launchAtLogin: parseBooleanSetting(
      settings.launchAtLogin,
      defaults.launchAtLogin,
    ),
  };
}

function parseStringSetting(value: string | undefined, fallback: string): string {
  return value ?? fallback;
}

function parseBooleanSetting(
  value: string | undefined,
  fallback: boolean,
): boolean {
  if (value === undefined) {
    return fallback;
  }

  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  return fallback;
}

function parseNumberSetting(
  value: string | undefined,
  fallback: number,
): number {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseStringArraySetting(
  value: string | undefined,
  fallback: string[],
): string[] {
  if (value === undefined) {
    return [...fallback];
  }

  try {
    const parsed = JSON.parse(value);

    if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
      return [...parsed];
    }
  } catch {
    return [...fallback];
  }

  return [...fallback];
}

function parseModelProviderSetting(
  value: string | undefined,
  fallback: AppModelProvider,
): AppModelProvider {
  if (value === undefined) {
    return fallback;
  }

  return APP_MODEL_PROVIDERS.includes(value as AppModelProvider)
    ? (value as AppModelProvider)
    : fallback;
}
