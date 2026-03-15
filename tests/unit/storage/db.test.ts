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
  it('commits wrapped transactions when the callback succeeds', () => {
    const db = openDatabase(':memory:');

    db.exec('CREATE TABLE transaction_test (value TEXT NOT NULL)');

    const insertValue = db.transaction((value: string) => {
      db.prepare('INSERT INTO transaction_test (value) VALUES (?)').run(value);
    });

    insertValue('committed');

    const row = db
      .prepare('SELECT value FROM transaction_test')
      .get() as { value: string } | undefined;

    expect(row).toEqual({ value: 'committed' });

    db.close();
  });

  it('rolls back wrapped transactions when the callback throws', () => {
    const db = openDatabase(':memory:');

    db.exec('CREATE TABLE transaction_test (value TEXT NOT NULL)');

    const insertValue = db.transaction((value: string) => {
      db.prepare('INSERT INTO transaction_test (value) VALUES (?)').run(value);
      throw new Error('rollback');
    });

    expect(() => insertValue('discarded')).toThrow('rollback');

    const row = db
      .prepare('SELECT COUNT(*) AS count FROM transaction_test')
      .get() as { count: number } | undefined;

    expect(row?.count).toBe(0);

    db.close();
  });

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

  it('creates the samples table with capture and analysis fields', () => {
    const db = openDatabase(':memory:');

    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='samples'")
      .get() as { name: string } | undefined;
    const columns = db
      .prepare('PRAGMA table_info(samples)')
      .all() as Array<{ name: string; notnull: 0 | 1 }>;

    expect(row?.name).toBe('samples');
    expect(columns).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'id', notnull: 0 }),
        expect.objectContaining({ name: 'captured_at', notnull: 1 }),
        expect.objectContaining({ name: 'image_path', notnull: 0 }),
        expect.objectContaining({ name: 'image_sha256', notnull: 0 }),
        expect.objectContaining({ name: 'frontmost_app', notnull: 0 }),
        expect.objectContaining({ name: 'window_title', notnull: 0 }),
        expect.objectContaining({ name: 'capture_source', notnull: 1 }),
        expect.objectContaining({ name: 'status', notnull: 1 }),
        expect.objectContaining({ name: 'skip_reason', notnull: 0 }),
        expect.objectContaining({ name: 'analysis_status', notnull: 1 }),
        expect.objectContaining({ name: 'analysis_attempts', notnull: 1 }),
        expect.objectContaining({ name: 'analysis_last_failed_at', notnull: 0 }),
        expect.objectContaining({ name: 'analysis_next_retry_at', notnull: 0 }),
        expect.objectContaining({ name: 'error_message', notnull: 0 }),
        expect.objectContaining({ name: 'created_at', notnull: 1 }),
        expect.objectContaining({ name: 'updated_at', notnull: 1 }),
      ]),
    );

    db.close();
  });

  it('creates the activities table with structured analysis fields', () => {
    const db = openDatabase(':memory:');

    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='activities'")
      .get() as { name: string } | undefined;
    const columns = db
      .prepare('PRAGMA table_info(activities)')
      .all() as Array<{ name: string; notnull: 0 | 1 }>;

    expect(row?.name).toBe('activities');
    expect(columns).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'id', notnull: 0 }),
        expect.objectContaining({ name: 'sample_id', notnull: 1 }),
        expect.objectContaining({ name: 'primary_activity', notnull: 1 }),
        expect.objectContaining({ name: 'category', notnull: 1 }),
        expect.objectContaining({ name: 'secondary_activity', notnull: 0 }),
        expect.objectContaining({ name: 'subject', notnull: 1 }),
        expect.objectContaining({ name: 'summary', notnull: 1 }),
        expect.objectContaining({ name: 'confidence', notnull: 1 }),
        expect.objectContaining({ name: 'evidence_json', notnull: 0 }),
        expect.objectContaining({ name: 'raw_model_json', notnull: 1 }),
        expect.objectContaining({ name: 'created_at', notnull: 1 }),
      ]),
    );

    db.close();
  });

  it('creates the daily_summaries table with summary tracking fields', () => {
    const db = openDatabase(':memory:');

    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='daily_summaries'")
      .get() as { name: string } | undefined;
    const columns = db
      .prepare('PRAGMA table_info(daily_summaries)')
      .all() as Array<{ name: string; notnull: 0 | 1 }>;

    expect(row?.name).toBe('daily_summaries');
    expect(columns).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'id', notnull: 0 }),
        expect.objectContaining({ name: 'day', notnull: 1 }),
        expect.objectContaining({ name: 'markdown_path', notnull: 0 }),
        expect.objectContaining({ name: 'status', notnull: 1 }),
        expect.objectContaining({ name: 'generated_at', notnull: 0 }),
        expect.objectContaining({ name: 'input_sample_count', notnull: 1 }),
        expect.objectContaining({ name: 'raw_model_json', notnull: 0 }),
      ]),
    );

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
        { id: '0002_samples', count: 1 },
        { id: '0003_activities', count: 1 },
        { id: '0004_daily_summaries', count: 1 },
        { id: '0005_sample_analysis_retry_bookkeeping', count: 1 },
      ]),
    );

    reopenedDatabase.close();
  });
});
