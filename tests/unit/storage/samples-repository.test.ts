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
      analysisLastFailedAt: null,
      analysisNextRetryAt: null,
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
      analysisLastFailedAt: null,
      analysisNextRetryAt: null,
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
      analysisLastFailedAt: '2026-03-12T10:05:00.000Z',
      analysisNextRetryAt: '2026-03-12T10:10:00.000Z',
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
      analysisLastFailedAt: '2026-03-12T10:05:00.000Z',
      analysisNextRetryAt: '2026-03-12T10:10:00.000Z',
      errorMessage: 'vision request timed out',
      createdAt: '2026-03-12T10:00:00.000Z',
      updatedAt: '2026-03-12T10:05:00.000Z',
    });

    const rowCount = db
      .prepare('SELECT COUNT(*) AS count FROM samples WHERE id = ?')
      .get('sample-update-1') as { count: number };

    expect(rowCount.count).toBe(1);
  });

  it('lists pending analysis work in capture order while excluding completed and non-runnable samples', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createSamplesRepository(db);

    repository.insertCapturedSample({
      id: 'sample-pending-1',
      capturedAt: '2026-03-12T08:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-pending-1.png',
      imageSha256: 'pending-sha',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T08:00:01.000Z',
      updatedAt: '2026-03-12T08:00:01.000Z',
    });
    repository.insertCapturedSample({
      id: 'sample-retry-eligible-1',
      capturedAt: '2026-03-12T08:10:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-retry-eligible-1.png',
      imageSha256: 'retry-eligible-sha',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T08:10:01.000Z',
      updatedAt: '2026-03-12T08:10:01.000Z',
    });
    repository.update('sample-retry-eligible-1', {
      analysisStatus: 'failed',
      analysisAttempts: 2,
      analysisLastFailedAt: '2026-03-12T08:10:30.000Z',
      analysisNextRetryAt: '2026-03-12T08:15:30.000Z',
      errorMessage: 'temporary provider error',
      updatedAt: '2026-03-12T08:10:30.000Z',
    });
    repository.insertCapturedSample({
      id: 'sample-retry-exhausted-1',
      capturedAt: '2026-03-12T08:20:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-retry-exhausted-1.png',
      imageSha256: 'retry-exhausted-sha',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T08:20:01.000Z',
      updatedAt: '2026-03-12T08:20:01.000Z',
    });
    repository.update('sample-retry-exhausted-1', {
      analysisStatus: 'failed',
      analysisAttempts: 3,
      analysisLastFailedAt: '2026-03-12T08:20:30.000Z',
      analysisNextRetryAt: null,
      errorMessage: 'permanent provider error',
      updatedAt: '2026-03-12T08:20:30.000Z',
    });
    repository.insertCapturedSample({
      id: 'sample-success-1',
      capturedAt: '2026-03-12T08:25:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-success-1.png',
      imageSha256: 'success-sha',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T08:25:01.000Z',
      updatedAt: '2026-03-12T08:25:01.000Z',
    });
    repository.update('sample-success-1', {
      analysisStatus: 'success',
      updatedAt: '2026-03-12T08:25:30.000Z',
    });
    repository.insertCapturedSample({
      id: 'sample-deleted-1',
      capturedAt: '2026-03-12T08:27:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-deleted-1.png',
      imageSha256: 'deleted-sha',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T08:27:01.000Z',
      updatedAt: '2026-03-12T08:27:01.000Z',
    });
    repository.update('sample-deleted-1', {
      status: 'deleted',
      updatedAt: '2026-03-12T08:27:30.000Z',
    });
    repository.insertSkippedSample({
      id: 'sample-skipped-1',
      capturedAt: '2026-03-12T08:30:00.000Z',
      captureSource: 'scheduler',
      skipReason: 'paused',
      createdAt: '2026-03-12T08:30:01.000Z',
      updatedAt: '2026-03-12T08:30:01.000Z',
    });

    expect(
      repository
        .listPendingAnalysisWork('2026-03-12T08:14:59.000Z')
        .map((sample) => sample.id),
    ).toEqual(['sample-pending-1']);
    expect(
      repository
        .listPendingAnalysisWork('2026-03-12T08:15:30.000Z')
        .map((sample) => sample.id),
    ).toEqual(['sample-pending-1', 'sample-retry-eligible-1']);
  });

  it('lists and deletes samples within a captured-at range', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createSamplesRepository(db);

    repository.insertCapturedSample({
      id: 'sample-range-1',
      capturedAt: '2026-03-13T02:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-13/sample-range-1.png',
      imageSha256: 'range-sha-1',
      captureSource: 'manual',
      createdAt: '2026-03-13T02:00:05.000Z',
      updatedAt: '2026-03-13T02:00:05.000Z',
    });
    repository.insertSkippedSample({
      id: 'sample-range-2',
      capturedAt: '2026-03-13T04:00:00.000Z',
      captureSource: 'scheduler',
      skipReason: 'paused',
      createdAt: '2026-03-13T04:00:05.000Z',
      updatedAt: '2026-03-13T04:00:05.000Z',
    });
    repository.insertCapturedSample({
      id: 'sample-range-3',
      capturedAt: '2026-03-14T00:30:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-14/sample-range-3.png',
      imageSha256: 'range-sha-3',
      captureSource: 'manual',
      createdAt: '2026-03-14T00:30:05.000Z',
      updatedAt: '2026-03-14T00:30:05.000Z',
    });

    expect(
      repository
        .listByCapturedAtRange(
          '2026-03-13T00:00:00.000Z',
          '2026-03-14T00:00:00.000Z',
        )
        .map((sample) => sample.id),
    ).toEqual(['sample-range-1', 'sample-range-2']);

    repository.deleteByIds(['sample-range-1', 'sample-range-2']);

    expect(repository.getById('sample-range-1')).toBeNull();
    expect(repository.getById('sample-range-2')).toBeNull();
    expect(repository.getById('sample-range-3')).toMatchObject({
      id: 'sample-range-3',
    });
  });
});
