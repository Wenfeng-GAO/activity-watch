import { afterEach, describe, expect, it } from 'vitest';

import { openDatabase } from '../../../src/lib/storage/db';
import { createActivitiesRepository } from '../../../src/lib/storage/activities-repository';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository';

describe('activities repository', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];

  afterEach(() => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }
  });

  it('creates activity rows and loads one day of records ordered by capture time', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const repository = createActivitiesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-activity-1',
      capturedAt: '2026-03-12T09:10:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-activity-1.png',
      imageSha256: 'sha-1',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T09:10:05.000Z',
      updatedAt: '2026-03-12T09:10:05.000Z',
    });
    samplesRepository.insertCapturedSample({
      id: 'sample-activity-2',
      capturedAt: '2026-03-12T09:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-activity-2.png',
      imageSha256: 'sha-2',
      frontmostApp: 'Terminal',
      windowTitle: 'vitest run',
      captureSource: 'manual',
      createdAt: '2026-03-12T09:00:05.000Z',
      updatedAt: '2026-03-12T09:00:05.000Z',
    });
    samplesRepository.insertCapturedSample({
      id: 'sample-activity-3',
      capturedAt: '2026-03-13T09:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-13/sample-activity-3.png',
      imageSha256: 'sha-3',
      frontmostApp: 'Docs',
      windowTitle: 'Spec review',
      captureSource: 'scheduler',
      createdAt: '2026-03-13T09:00:05.000Z',
      updatedAt: '2026-03-13T09:00:05.000Z',
    });
    samplesRepository.update('sample-activity-1', {
      analysisStatus: 'success',
      updatedAt: '2026-03-12T09:10:10.000Z',
    });
    samplesRepository.update('sample-activity-2', {
      analysisStatus: 'success',
      updatedAt: '2026-03-12T09:00:10.000Z',
    });
    samplesRepository.update('sample-activity-3', {
      analysisStatus: 'success',
      updatedAt: '2026-03-13T09:00:10.000Z',
    });

    repository.create({
      id: 'activity-1',
      sampleId: 'sample-activity-1',
      primaryActivity: 'coding',
      category: 'coding',
      secondaryActivity: 'Editing the activities repository',
      subject: 'activity-watch',
      summary: 'Working on the SQLite repository implementation.',
      confidence: 0.94,
      evidence: ['VS Code is visible', 'TypeScript storage files are open'],
      rawModel: {
        category: 'coding',
        confidence: 0.94,
      },
      createdAt: '2026-03-12T09:10:10.000Z',
    });
    repository.create({
      id: 'activity-2',
      sampleId: 'sample-activity-2',
      primaryActivity: 'testing',
      category: 'review',
      secondaryActivity: null,
      subject: 'activity-watch',
      summary: 'Running repository tests from Terminal.',
      confidence: 0.61,
      evidence: null,
      rawModel: {
        category: 'review',
        confidence: 0.61,
      },
      createdAt: '2026-03-12T09:00:10.000Z',
    });
    repository.create({
      id: 'activity-3',
      sampleId: 'sample-activity-3',
      primaryActivity: 'reading',
      category: 'reading',
      secondaryActivity: 'Reviewing design notes',
      subject: 'docs',
      summary: 'Reading design docs for the next story.',
      confidence: 0.73,
      evidence: ['Browser tab shows the design document'],
      rawModel: {
        category: 'reading',
        confidence: 0.73,
      },
      createdAt: '2026-03-13T09:00:10.000Z',
    });

    expect(repository.listByDay('2026-03-12')).toEqual([
      {
        id: 'activity-2',
        sampleId: 'sample-activity-2',
        capturedAt: '2026-03-12T09:00:00.000Z',
        primaryActivity: 'testing',
        category: 'review',
        secondaryActivity: null,
        subject: 'activity-watch',
        summary: 'Running repository tests from Terminal.',
        confidence: 0.61,
        evidence: null,
        rawModel: {
          category: 'review',
          confidence: 0.61,
        },
        createdAt: '2026-03-12T09:00:10.000Z',
      },
      {
        id: 'activity-1',
        sampleId: 'sample-activity-1',
        capturedAt: '2026-03-12T09:10:00.000Z',
        primaryActivity: 'coding',
        category: 'coding',
        secondaryActivity: 'Editing the activities repository',
        subject: 'activity-watch',
        summary: 'Working on the SQLite repository implementation.',
        confidence: 0.94,
        evidence: ['VS Code is visible', 'TypeScript storage files are open'],
        rawModel: {
          category: 'coding',
          confidence: 0.94,
        },
        createdAt: '2026-03-12T09:10:10.000Z',
      },
    ]);
  });

  it('excludes activities whose samples should not participate in summary generation', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const repository = createActivitiesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-summary-included',
      capturedAt: '2026-03-12T10:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-summary-included.png',
      imageSha256: 'sha-included',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T10:00:05.000Z',
      updatedAt: '2026-03-12T10:00:05.000Z',
    });
    samplesRepository.update('sample-summary-included', {
      analysisStatus: 'success',
      updatedAt: '2026-03-12T10:00:10.000Z',
    });
    samplesRepository.insertCapturedSample({
      id: 'sample-summary-deleted',
      capturedAt: '2026-03-12T10:10:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-summary-deleted.png',
      imageSha256: 'sha-deleted',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T10:10:05.000Z',
      updatedAt: '2026-03-12T10:10:05.000Z',
    });
    samplesRepository.update('sample-summary-deleted', {
      analysisStatus: 'success',
      status: 'deleted',
      updatedAt: '2026-03-12T10:10:10.000Z',
    });
    samplesRepository.insertCapturedSample({
      id: 'sample-summary-failed',
      capturedAt: '2026-03-12T10:20:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-summary-failed.png',
      imageSha256: 'sha-failed',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T10:20:05.000Z',
      updatedAt: '2026-03-12T10:20:05.000Z',
    });
    samplesRepository.update('sample-summary-failed', {
      analysisStatus: 'failed',
      analysisAttempts: 1,
      errorMessage: 'provider timeout',
      updatedAt: '2026-03-12T10:20:10.000Z',
    });

    repository.create({
      id: 'activity-summary-included',
      sampleId: 'sample-summary-included',
      primaryActivity: 'coding',
      category: 'coding',
      subject: 'activity-watch',
      summary: 'Included in the daily summary.',
      confidence: 0.95,
      rawModel: { category: 'coding', confidence: 0.95 },
      createdAt: '2026-03-12T10:00:15.000Z',
    });
    repository.create({
      id: 'activity-summary-deleted',
      sampleId: 'sample-summary-deleted',
      primaryActivity: 'reviewing',
      category: 'review',
      subject: 'cleanup',
      summary: 'Should be excluded because the sample was deleted.',
      confidence: 0.7,
      rawModel: { category: 'review', confidence: 0.7 },
      createdAt: '2026-03-12T10:10:15.000Z',
    });
    repository.create({
      id: 'activity-summary-failed',
      sampleId: 'sample-summary-failed',
      primaryActivity: 'debugging',
      category: 'ops',
      subject: 'analysis',
      summary: 'Should be excluded because analysis is not successful.',
      confidence: 0.65,
      rawModel: { category: 'ops', confidence: 0.65 },
      createdAt: '2026-03-12T10:20:15.000Z',
    });

    expect(repository.listByDay('2026-03-12')).toEqual([
      {
        id: 'activity-summary-included',
        sampleId: 'sample-summary-included',
        capturedAt: '2026-03-12T10:00:00.000Z',
        primaryActivity: 'coding',
        category: 'coding',
        secondaryActivity: null,
        subject: 'activity-watch',
        summary: 'Included in the daily summary.',
        confidence: 0.95,
        evidence: null,
        rawModel: {
          category: 'coding',
          confidence: 0.95,
        },
        createdAt: '2026-03-12T10:00:15.000Z',
      },
    ]);
  });

  it('deletes activities by sample ids without touching other rows', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const repository = createActivitiesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-delete-1',
      capturedAt: '2026-03-13T09:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-13/sample-delete-1.png',
      imageSha256: 'delete-sha-1',
      captureSource: 'manual',
      createdAt: '2026-03-13T09:00:05.000Z',
      updatedAt: '2026-03-13T09:00:05.000Z',
    });
    samplesRepository.insertCapturedSample({
      id: 'sample-delete-2',
      capturedAt: '2026-03-13T09:30:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-13/sample-delete-2.png',
      imageSha256: 'delete-sha-2',
      captureSource: 'manual',
      createdAt: '2026-03-13T09:30:05.000Z',
      updatedAt: '2026-03-13T09:30:05.000Z',
    });
    samplesRepository.update('sample-delete-1', {
      analysisStatus: 'success',
      updatedAt: '2026-03-13T09:00:10.000Z',
    });
    samplesRepository.update('sample-delete-2', {
      analysisStatus: 'success',
      updatedAt: '2026-03-13T09:30:10.000Z',
    });

    repository.create({
      id: 'activity-delete-1',
      sampleId: 'sample-delete-1',
      primaryActivity: 'coding',
      category: 'coding',
      subject: 'delete-today',
      summary: 'Delete me.',
      confidence: 0.9,
      rawModel: { category: 'coding' },
      createdAt: '2026-03-13T09:00:15.000Z',
    });
    repository.create({
      id: 'activity-delete-2',
      sampleId: 'sample-delete-2',
      primaryActivity: 'reading',
      category: 'reading',
      subject: 'keep',
      summary: 'Keep me.',
      confidence: 0.8,
      rawModel: { category: 'reading' },
      createdAt: '2026-03-13T09:30:15.000Z',
    });

    expect(repository.deleteBySampleIds(['sample-delete-1'])).toBe(1);
    expect(repository.listByDay('2026-03-13')).toEqual([
      expect.objectContaining({
        id: 'activity-delete-2',
      }),
    ]);
  });
});
