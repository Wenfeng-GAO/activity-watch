import { afterEach, describe, expect, it } from 'vitest';

import { openDatabase } from '../../../src/lib/storage/db';
import { createDailySummariesRepository } from '../../../src/lib/storage/daily-summaries-repository';

describe('daily summaries repository', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];

  afterEach(() => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }
  });

  it('creates pending daily summary rows with nullable fields preserved', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createDailySummariesRepository(db);

    repository.create({
      id: 'summary-2026-03-12',
      day: '2026-03-12',
      status: 'pending',
    });

    expect(repository.getByDay('2026-03-12')).toEqual({
      id: 'summary-2026-03-12',
      day: '2026-03-12',
      markdownPath: null,
      status: 'pending',
      generatedAt: null,
      inputSampleCount: 0,
      rawModel: null,
    });
  });

  it('updates an existing summary row in place', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createDailySummariesRepository(db);

    repository.create({
      id: 'summary-2026-03-13',
      day: '2026-03-13',
      status: 'pending',
      inputSampleCount: 2,
    });

    repository.update('summary-2026-03-13', {
      status: 'success',
      markdownPath: '/tmp/summaries/2026-03-13.md',
      generatedAt: '2026-03-13T21:30:00.000Z',
      inputSampleCount: 4,
      rawModel: {
        sections: 3,
        language: 'markdown',
      },
    });

    expect(repository.getByDay('2026-03-13')).toEqual({
      id: 'summary-2026-03-13',
      day: '2026-03-13',
      markdownPath: '/tmp/summaries/2026-03-13.md',
      status: 'success',
      generatedAt: '2026-03-13T21:30:00.000Z',
      inputSampleCount: 4,
      rawModel: {
        sections: 3,
        language: 'markdown',
      },
    });

    repository.update('summary-2026-03-13', {
      status: 'failed',
      markdownPath: null,
      generatedAt: null,
      rawModel: null,
    });

    expect(repository.getByDay('2026-03-13')).toEqual({
      id: 'summary-2026-03-13',
      day: '2026-03-13',
      markdownPath: null,
      status: 'failed',
      generatedAt: null,
      inputSampleCount: 4,
      rawModel: null,
    });

    const rowCount = db
      .prepare('SELECT COUNT(*) AS count FROM daily_summaries WHERE id = ?')
      .get('summary-2026-03-13') as { count: number };

    expect(rowCount.count).toBe(1);
  });

  it('deletes the summary row for one day', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createDailySummariesRepository(db);

    repository.create({
      id: 'summary-2026-03-13',
      day: '2026-03-13',
      markdownPath: '/tmp/summaries/2026-03-13.md',
      status: 'success',
    });
    repository.create({
      id: 'summary-2026-03-14',
      day: '2026-03-14',
      markdownPath: '/tmp/summaries/2026-03-14.md',
      status: 'success',
    });

    repository.deleteByDay('2026-03-13');

    expect(repository.getByDay('2026-03-13')).toBeNull();
    expect(repository.getByDay('2026-03-14')).toEqual(
      expect.objectContaining({
        id: 'summary-2026-03-14',
      }),
    );
  });
});
