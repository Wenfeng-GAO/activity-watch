import { afterEach, describe, expect, it } from 'vitest';

import { createDefaultSettings } from '../../../src/lib/domain/config';
import { createAppSettingsRepository } from '../../../src/lib/storage/app-settings-repository';
import { openDatabase } from '../../../src/lib/storage/db';

describe('app settings repository', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];

  afterEach(() => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }
  });

  it('returns default settings when no settings are stored', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createAppSettingsRepository(db);

    expect(repository.get()).toEqual(createDefaultSettings());
  });

  it('persists typed settings and reads them back', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createAppSettingsRepository(db);

    repository.set({
      captureIntervalMinutes: 5,
      screenshotRetentionDays: 30,
      summaryGenerateTime: '08:45',
      excludedApps: ['Slack', 'Calendar'],
      launchAtLogin: true,
    });

    expect(repository.get()).toEqual({
      captureIntervalMinutes: 5,
      screenshotRetentionDays: 30,
      summaryGenerateTime: '08:45',
      excludedApps: ['Slack', 'Calendar'],
      launchAtLogin: true,
    });

    const rows = db
      .prepare('SELECT key, value FROM app_settings ORDER BY key')
      .all() as Array<{ key: string; value: string }>;

    expect(rows).toEqual([
      { key: 'captureIntervalMinutes', value: '5' },
      { key: 'excludedApps', value: '["Slack","Calendar"]' },
      { key: 'launchAtLogin', value: 'true' },
      { key: 'screenshotRetentionDays', value: '30' },
      { key: 'summaryGenerateTime', value: '08:45' },
    ]);
  });

  it('updates existing keys instead of inserting duplicates', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createAppSettingsRepository(db);

    repository.set({
      captureIntervalMinutes: 10,
      screenshotRetentionDays: 7,
      summaryGenerateTime: '21:30',
      excludedApps: [],
      launchAtLogin: false,
    });
    repository.set({
      captureIntervalMinutes: 20,
      screenshotRetentionDays: 14,
      summaryGenerateTime: '19:15',
      excludedApps: ['Terminal'],
      launchAtLogin: true,
    });

    expect(repository.get()).toEqual({
      captureIntervalMinutes: 20,
      screenshotRetentionDays: 14,
      summaryGenerateTime: '19:15',
      excludedApps: ['Terminal'],
      launchAtLogin: true,
    });

    const rowCount = db
      .prepare('SELECT COUNT(*) AS count FROM app_settings')
      .get() as { count: number };

    expect(rowCount.count).toBe(5);
  });
});
