import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { openDatabase } from '../../../src/lib/storage/db';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((tempDir) => rm(tempDir, { recursive: true, force: true })),
  );
});

describe('openDatabase', () => {
  it('supports in-memory databases for tests', () => {
    const db = openDatabase(':memory:');

    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='aw_migrations'")
      .get() as { name: string } | undefined;

    expect(row?.name).toBe('aw_migrations');

    db.close();
  });

  it('creates the app_settings table', () => {
    const db = openDatabase(':memory:');

    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='app_settings'")
      .get() as { name: string } | undefined;

    expect(row?.name).toBe('app_settings');

    db.close();
  });

  it('records each applied migration only once when reopening the same file', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'activity-watch-db-'));
    tempDirs.push(tempDir);

    const filename = path.join(tempDir, 'app.db');

    openDatabase(filename).close();
    const reopenedDatabase = openDatabase(filename);

    const rows = reopenedDatabase
      .prepare('SELECT id, COUNT(*) AS count FROM aw_migrations GROUP BY id ORDER BY id')
      .all() as Array<{ id: string; count: number }>;

    expect(rows).toEqual(
      expect.arrayContaining([
        { id: '0000_bootstrap', count: 1 },
        { id: '0001_app_settings', count: 1 },
      ]),
    );

    reopenedDatabase.close();
  });
});
