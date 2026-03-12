import {
  createDefaultSettings,
  deserializeAppSettings,
  serializeAppSettings,
  type AppSettings,
  type SerializedAppSettings,
} from '../domain/config.js';
import type { AppDatabase } from './db.js';

export type AppSettingsRepository = {
  get(): AppSettings;
  set(settings: AppSettings): void;
};

type AppSettingsRow = {
  key: string;
  value: string;
};

const SETTING_KEYS = Object.keys(
  serializeAppSettings(createDefaultSettings()),
) as Array<keyof SerializedAppSettings>;

const UPSERT_SETTING_SQL = `
  INSERT INTO app_settings (key, value, updated_at)
  VALUES (?, ?, ?)
  ON CONFLICT(key) DO UPDATE SET
    value = excluded.value,
    updated_at = excluded.updated_at
`;

export function createAppSettingsRepository(
  db: AppDatabase,
): AppSettingsRepository {
  const selectAllStatement = db.prepare<[], AppSettingsRow>(
    'SELECT key, value FROM app_settings ORDER BY key',
  );
  const upsertStatement = db.prepare(UPSERT_SETTING_SQL);
  const saveSettings = db.transaction((settings: AppSettings) => {
    const serializedSettings = serializeAppSettings(settings);
    const updatedAt = new Date().toISOString();

    for (const key of SETTING_KEYS) {
      upsertStatement.run(key, serializedSettings[key], updatedAt);
    }
  });

  return {
    get() {
      const serializedSettings: Partial<SerializedAppSettings> = {};

      for (const row of selectAllStatement.all()) {
        if (isSerializedAppSettingsKey(row.key)) {
          serializedSettings[row.key] = row.value;
        }
      }

      return deserializeAppSettings(serializedSettings);
    },
    set(settings) {
      saveSettings(settings);
    },
  };
}

function isSerializedAppSettingsKey(
  key: string,
): key is keyof SerializedAppSettings {
  return SETTING_KEYS.includes(key as keyof SerializedAppSettings);
}
