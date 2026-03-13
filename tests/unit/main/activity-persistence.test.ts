import { afterEach, describe, expect, it } from 'vitest';

import { createActivitiesRepository } from '../../../src/lib/storage/activities-repository';
import { openDatabase } from '../../../src/lib/storage/db';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository';
import { persistAnalyzedActivity } from '../../../src/main/activity-persistence';

describe('persistAnalyzedActivity', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];

  afterEach(() => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }
  });

  it('creates an activity row linked to the analyzed sample with normalized fields and raw model output', () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-activity-persist-1',
      capturedAt: '2026-03-13T08:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-13/sample-activity-persist-1.png',
      imageSha256: 'sample-sha-1',
      frontmostApp: 'Code',
      windowTitle: 'activity-persistence.ts',
      captureSource: 'scheduler',
      createdAt: '2026-03-13T08:00:05.000Z',
      updatedAt: '2026-03-13T08:00:05.000Z',
    });
    samplesRepository.update('sample-activity-persist-1', {
      analysisStatus: 'success',
      updatedAt: '2026-03-13T08:00:10.000Z',
    });

    persistAnalyzedActivity(
      {
        activitiesRepository,
        createActivityId: () => 'activity-persisted-1',
      },
      {
        status: 'success',
        sampleId: 'sample-activity-persist-1',
        rawModel: {
          primary_activity: ' Coding ',
          category: 'coding',
          secondary_activity: ' pair programming ',
          subject: ' activity-watch ',
          summary: ' Reviewing the new activity persistence helper. ',
          confidence: 0.92,
          evidence: ['VS Code', 'Terminal', 'VS Code'],
        },
        normalized: {
          primaryActivity: 'Coding',
          category: 'coding',
          secondaryActivity: 'pair programming',
          subject: 'activity-watch',
          summary: 'Reviewing the new activity persistence helper.',
          confidence: 0.92,
          evidence: ['VS Code', 'Terminal'],
        },
        providerResult: {
          provider: 'openai-compatible',
          model: 'gpt-4.1-mini',
          rawText: '{}',
        },
      },
    );

    expect(activitiesRepository.listByDay('2026-03-13')).toEqual([
      {
        id: 'activity-persisted-1',
        sampleId: 'sample-activity-persist-1',
        capturedAt: '2026-03-13T08:00:00.000Z',
        primaryActivity: 'Coding',
        category: 'coding',
        secondaryActivity: 'pair programming',
        subject: 'activity-watch',
        summary: 'Reviewing the new activity persistence helper.',
        confidence: 0.92,
        evidence: ['VS Code', 'Terminal'],
        rawModel: {
          primary_activity: ' Coding ',
          category: 'coding',
          secondary_activity: ' pair programming ',
          subject: ' activity-watch ',
          summary: ' Reviewing the new activity persistence helper. ',
          confidence: 0.92,
          evidence: ['VS Code', 'Terminal', 'VS Code'],
        },
        createdAt: expect.any(String),
      },
    ]);
  });
});
