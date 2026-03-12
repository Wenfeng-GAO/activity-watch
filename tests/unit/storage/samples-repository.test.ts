import { afterEach, describe, expect, it } from 'vitest';

import { openDatabase } from '../../../src/lib/storage/db';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository';

describe('samples repository', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];

  afterEach(() => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }
  });

  it('inserts captured sample rows with pending analysis status', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createSamplesRepository(db);

    repository.insertCapturedSample({
      id: 'sample-captured-1',
      capturedAt: '2026-03-12T08:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-captured-1.png',
      imageSha256: 'abc123',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch',
      captureSource: 'manual',
      createdAt: '2026-03-12T08:00:05.000Z',
      updatedAt: '2026-03-12T08:00:05.000Z',
    });

    expect(repository.getById('sample-captured-1')).toEqual({
      id: 'sample-captured-1',
      capturedAt: '2026-03-12T08:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-captured-1.png',
      imageSha256: 'abc123',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch',
      captureSource: 'manual',
      status: 'captured',
      skipReason: null,
      analysisStatus: 'pending',
      analysisAttempts: 0,
      errorMessage: null,
      createdAt: '2026-03-12T08:00:05.000Z',
      updatedAt: '2026-03-12T08:00:05.000Z',
    });
  });

  it('inserts skipped sample rows without screenshot metadata', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createSamplesRepository(db);

    repository.insertSkippedSample({
      id: 'sample-skipped-1',
      capturedAt: '2026-03-12T09:00:00.000Z',
      frontmostApp: 'Slack',
      windowTitle: 'Daily standup',
      captureSource: 'scheduler',
      skipReason: 'paused',
      createdAt: '2026-03-12T09:00:10.000Z',
      updatedAt: '2026-03-12T09:00:10.000Z',
    });

    expect(repository.getById('sample-skipped-1')).toEqual({
      id: 'sample-skipped-1',
      capturedAt: '2026-03-12T09:00:00.000Z',
      imagePath: null,
      imageSha256: null,
      frontmostApp: 'Slack',
      windowTitle: 'Daily standup',
      captureSource: 'scheduler',
      status: 'skipped',
      skipReason: 'paused',
      analysisStatus: 'pending',
      analysisAttempts: 0,
      errorMessage: null,
      createdAt: '2026-03-12T09:00:10.000Z',
      updatedAt: '2026-03-12T09:00:10.000Z',
    });
  });

  it('updates sample rows in place', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createSamplesRepository(db);

    repository.insertSkippedSample({
      id: 'sample-update-1',
      capturedAt: '2026-03-12T10:00:00.000Z',
      frontmostApp: 'Calendar',
      windowTitle: 'Focus time',
      captureSource: 'scheduler',
      skipReason: 'excluded-app',
      createdAt: '2026-03-12T10:00:00.000Z',
      updatedAt: '2026-03-12T10:00:00.000Z',
    });

    repository.update('sample-update-1', {
      status: 'captured',
      skipReason: null,
      imagePath: '/tmp/screenshots/2026-03-12/sample-update-1.png',
      imageSha256: 'updated-sha',
      analysisStatus: 'failed',
      analysisAttempts: 2,
      errorMessage: 'vision request timed out',
      updatedAt: '2026-03-12T10:05:00.000Z',
    });

    expect(repository.getById('sample-update-1')).toEqual({
      id: 'sample-update-1',
      capturedAt: '2026-03-12T10:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-update-1.png',
      imageSha256: 'updated-sha',
      frontmostApp: 'Calendar',
      windowTitle: 'Focus time',
      captureSource: 'scheduler',
      status: 'captured',
      skipReason: null,
      analysisStatus: 'failed',
      analysisAttempts: 2,
      errorMessage: 'vision request timed out',
      createdAt: '2026-03-12T10:00:00.000Z',
      updatedAt: '2026-03-12T10:05:00.000Z',
    });

    const rowCount = db
      .prepare('SELECT COUNT(*) AS count FROM samples WHERE id = ?')
      .get('sample-update-1') as { count: number };

    expect(rowCount.count).toBe(1);
  });
});
