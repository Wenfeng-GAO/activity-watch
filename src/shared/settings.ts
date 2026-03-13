import type { AppSettings } from '../lib/domain/config.js';

export type ActivityWatchSettingsViewModel = {
  settings: AppSettings;
  hasModelApiKey: boolean;
};
