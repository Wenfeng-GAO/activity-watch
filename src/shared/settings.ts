import type { AppSettings } from '../lib/domain/config.js';

export type ActivityWatchSettingsViewModel = {
  settings: AppSettings;
  hasModelApiKey: boolean;
};

export type ActivityWatchSettingsSaveInput = {
  settings: AppSettings;
  modelApiKey?: string | null;
};

export type ActivityWatchModelConnectionTestInput = {
  settings: AppSettings;
  modelApiKey?: string | null;
};

export type ActivityWatchModelConnectionFailureReason =
  | 'missing-model-config'
  | 'missing-api-key'
  | 'provider-request-failed'
  | 'model-not-found';

export type ActivityWatchModelConnectionTestResult =
  | {
      status: 'connected';
      provider: AppSettings['modelProvider'];
      checkedModels: string[];
      message: string;
    }
  | {
      status: 'failed';
      reason: ActivityWatchModelConnectionFailureReason;
      message: string;
      details?: string;
    };
