import { afterEach, describe, expect, it } from 'vitest';

import { openDatabase } from '../../../src/lib/storage/db';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository';
import {
  createSkippedCaptureResult,
  persistCaptureResult,
} from '../../../src/main/capture';

describe('persistCaptureResult', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];

  afterEach(() => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }
  });

  it('writes captured sample rows with screenshot path and context', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createSamplesRepository(db);

    persistCaptureResult(repository, {
      status: 'captured',
      id: 'capture-1',
      capturedAt: '2026-03-12T11:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/2026-03-12T11-00-00.000Z.png',
      imageSha256: 'capture-sha-1',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T11:00:05.000Z',
      updatedAt: '2026-03-12T11:00:05.000Z',
    });

    expect(repository.getById('capture-1')).toEqual({
      id: 'capture-1',
      capturedAt: '2026-03-12T11:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/2026-03-12T11-00-00.000Z.png',
      imageSha256: 'capture-sha-1',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch',
      captureSource: 'scheduler',
      status: 'captured',
      skipReason: null,
      analysisStatus: 'pending',
      analysisAttempts: 0,
      analysisLastFailedAt: null,
      analysisNextRetryAt: null,
      errorMessage: null,
      createdAt: '2026-03-12T11:00:05.000Z',
      updatedAt: '2026-03-12T11:00:05.000Z',
    });
  });

  it('writes skipped sample rows with no screenshot path and a skip reason', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createSamplesRepository(db);

    persistCaptureResult(repository, {
      status: 'skipped',
      id: 'capture-2',
      capturedAt: '2026-03-12T11:10:00.000Z',
      frontmostApp: '1Password',
      windowTitle: 'Vault',
      captureSource: 'scheduler',
      skipReason: 'excluded-app',
      createdAt: '2026-03-12T11:10:05.000Z',
      updatedAt: '2026-03-12T11:10:05.000Z',
    });

    expect(repository.getById('capture-2')).toEqual({
      id: 'capture-2',
      capturedAt: '2026-03-12T11:10:00.000Z',
      imagePath: null,
      imageSha256: null,
      frontmostApp: '1Password',
      windowTitle: 'Vault',
      captureSource: 'scheduler',
      status: 'skipped',
      skipReason: 'excluded-app',
      analysisStatus: 'pending',
      analysisAttempts: 0,
      analysisLastFailedAt: null,
      analysisNextRetryAt: null,
      errorMessage: null,
      createdAt: '2026-03-12T11:10:05.000Z',
      updatedAt: '2026-03-12T11:10:05.000Z',
    });
  });

  it('persists helper-built skipped samples without creating pending analysis work', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createSamplesRepository(db);
    const result = createSkippedCaptureResult(
      {
        capturedAt: new Date('2026-03-12T11:20:00.000Z'),
        captureSource: 'scheduler',
        skipReason: 'needs-permission',
        frontmostApp: 'System Settings',
        windowTitle: 'Privacy & Security',
      },
      {
        createSampleId: () => 'capture-3',
        now: () => new Date('2026-03-12T11:20:05.000Z'),
      },
    );

    persistCaptureResult(repository, result);

    expect(repository.getById('capture-3')).toEqual({
      id: 'capture-3',
      capturedAt: '2026-03-12T11:20:00.000Z',
      imagePath: null,
      imageSha256: null,
      frontmostApp: 'System Settings',
      windowTitle: 'Privacy & Security',
      captureSource: 'scheduler',
      status: 'skipped',
      skipReason: 'needs-permission',
      analysisStatus: 'pending',
      analysisAttempts: 0,
      analysisLastFailedAt: null,
      analysisNextRetryAt: null,
      errorMessage: null,
      createdAt: '2026-03-12T11:20:05.000Z',
      updatedAt: '2026-03-12T11:20:05.000Z',
    });
    expect(repository.listPendingAnalysisWork()).toEqual([]);
  });
});
