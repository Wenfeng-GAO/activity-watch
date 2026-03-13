import type { App } from 'electron';

import type { AppSettings } from '../lib/domain/config.js';
import type { AppSettingsRepository } from '../lib/storage/app-settings-repository.js';
import type {
  ActivityWatchSettingsSaveInput,
  ActivityWatchSettingsViewModel,
} from '../shared/settings.js';
import {
  readLaunchAtLoginSetting,
  syncLaunchAtLoginSetting,
} from './launch-at-login.js';
import type {
  KeychainModelApiKeyDeleter,
  KeychainModelApiKeyReader,
  KeychainModelApiKeyWriter,
} from './keychain-model-api-key.js';
export type { ActivityWatchSettingsSaveInput } from '../shared/settings.js';

export interface ActivityWatchSettingsService {
  load(): Promise<ActivityWatchSettingsViewModel>;
  save(
    input: ActivityWatchSettingsSaveInput,
  ): Promise<ActivityWatchSettingsViewModel>;
}

export interface ActivityWatchSettingsServiceDependencies {
  settingsRepository: Pick<AppSettingsRepository, 'get' | 'set'>;
  modelApiKeyReader: Pick<KeychainModelApiKeyReader, 'read'>;
  modelApiKeyWriter: Pick<KeychainModelApiKeyWriter, 'write'>;
  modelApiKeyDeleter: Pick<KeychainModelApiKeyDeleter, 'delete'>;
  electronApp: Pick<App, 'getLoginItemSettings' | 'setLoginItemSettings'>;
}

export function createActivityWatchSettingsService(
  dependencies: ActivityWatchSettingsServiceDependencies,
): ActivityWatchSettingsService {
  return {
    async load() {
      const settings = loadSettingsWithRealLaunchAtLoginStatus(
        dependencies.settingsRepository,
        dependencies.electronApp,
      );

      return createSettingsViewModel(
        settings,
        await hasStoredModelApiKey(dependencies.modelApiKeyReader),
      );
    },
    async save(input) {
      dependencies.settingsRepository.set(input.settings);
      syncLaunchAtLoginSetting(
        dependencies.electronApp,
        input.settings.launchAtLogin,
      );
      await syncModelApiKey(input, dependencies);

      return createSettingsViewModel(
        input.settings,
        await hasStoredModelApiKey(dependencies.modelApiKeyReader),
      );
    },
  };
}

function loadSettingsWithRealLaunchAtLoginStatus(
  settingsRepository: Pick<AppSettingsRepository, 'get' | 'set'>,
  electronApp: ActivityWatchSettingsServiceDependencies['electronApp'],
): AppSettings {
  const storedSettings = settingsRepository.get();
  const launchAtLogin = readLaunchAtLoginSetting(electronApp);

  if (storedSettings.launchAtLogin === launchAtLogin) {
    return storedSettings;
  }

  const nextSettings = {
    ...storedSettings,
    launchAtLogin,
  };
  settingsRepository.set(nextSettings);

  return nextSettings;
}

async function syncModelApiKey(
  input: ActivityWatchSettingsSaveInput,
  dependencies: Pick<
    ActivityWatchSettingsServiceDependencies,
    'modelApiKeyWriter' | 'modelApiKeyDeleter'
  >,
): Promise<void> {
  if (input.modelApiKey === undefined) {
    return;
  }

  if (typeof input.modelApiKey === 'string' && input.modelApiKey.trim().length > 0) {
    const result = await dependencies.modelApiKeyWriter.write(input.modelApiKey);

    if (result.status === 'failed') {
      throw new Error(result.message);
    }

    return;
  }

  const result = await dependencies.modelApiKeyDeleter.delete();

  if (result.status === 'failed') {
    throw new Error(result.message);
  }
}

async function hasStoredModelApiKey(
  modelApiKeyReader: Pick<KeychainModelApiKeyReader, 'read'>,
): Promise<boolean> {
  const result = await modelApiKeyReader.read();
  return result.status === 'found';
}

function createSettingsViewModel(
  settings: AppSettings,
  hasModelApiKey: boolean,
): ActivityWatchSettingsViewModel {
  return {
    settings,
    hasModelApiKey,
  };
}
