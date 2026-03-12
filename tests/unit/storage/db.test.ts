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

  it('records bootstrap migrations only once when reopening the same file', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'activity-watch-db-'));
    tempDirs.push(tempDir);

    const filename = path.join(tempDir, 'app.db');

    openDatabase(filename).close();
    const reopenedDatabase = openDatabase(filename);

    const row = reopenedDatabase
      .prepare('SELECT COUNT(*) AS count FROM aw_migrations')
      .get() as { count: number };

    expect(row.count).toBe(1);

    reopenedDatabase.close();
  });
});
