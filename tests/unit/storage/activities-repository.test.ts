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
});
