import { afterEach, describe, expect, it, vi } from 'vitest';

import { createActivitiesRepository } from '../../../src/lib/storage/activities-repository';
import { openDatabase } from '../../../src/lib/storage/db';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository';
import { processPendingAnalyses } from '../../../src/main/analysis-queue';

describe('processPendingAnalyses', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];

  afterEach(() => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }
  });

  it('processes pending captured samples through provider, validation, normalization, and persistence', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-pending-1',
      capturedAt: '2026-03-12T09:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-pending-1.png',
      imageSha256: 'sample-sha-1',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch - analysis-queue.ts',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T09:00:01.000Z',
      updatedAt: '2026-03-12T09:00:01.000Z',
    });
    samplesRepository.insertSkippedSample({
      id: 'sample-skipped-1',
      capturedAt: '2026-03-12T09:10:00.000Z',
      frontmostApp: '1Password',
      windowTitle: 'Vault',
      captureSource: 'scheduler',
      skipReason: 'excluded-app',
      createdAt: '2026-03-12T09:10:01.000Z',
      updatedAt: '2026-03-12T09:10:01.000Z',
    });
    samplesRepository.insertCapturedSample({
      id: 'sample-success-1',
      capturedAt: '2026-03-12T09:20:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-success-1.png',
      imageSha256: 'sample-sha-2',
      frontmostApp: 'Terminal',
      windowTitle: 'npm test',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T09:20:01.000Z',
      updatedAt: '2026-03-12T09:20:01.000Z',
    });
    samplesRepository.update('sample-success-1', {
      analysisStatus: 'success',
      updatedAt: '2026-03-12T09:20:30.000Z',
    });

    const provider = {
      analyzeScreenshot: vi.fn(async () => ({
        provider: 'openai-compatible',
        model: 'gpt-4.1-mini',
        rawText: JSON.stringify({
          primary_activity: 'Coding',
          category: 'coding',
          secondary_activity: ' coding ',
          subject: ' activity-watch ',
          summary: ' Working   on the analysis queue worker. ',
          confidence: 0.87,
          evidence: ['VS Code is open', 'Terminal output', 'VS Code is open'],
        }),
      })),
    };

    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
        createActivityId: () => 'activity-processed-1',
      }),
    ).resolves.toEqual({
      processedSampleIds: ['sample-pending-1'],
    });

    expect(provider.analyzeScreenshot).toHaveBeenCalledTimes(1);
    expect(provider.analyzeScreenshot).toHaveBeenCalledWith(
      expect.objectContaining({
        imagePath: '/tmp/screenshots/2026-03-12/sample-pending-1.png',
      }),
    );

    expect(activitiesRepository.listByDay('2026-03-12')).toEqual([
      {
        id: 'activity-processed-1',
        sampleId: 'sample-pending-1',
        capturedAt: '2026-03-12T09:00:00.000Z',
        primaryActivity: 'Coding',
        category: 'coding',
        secondaryActivity: null,
        subject: 'activity-watch',
        summary: 'Working on the analysis queue worker.',
        confidence: 0.87,
        evidence: ['VS Code is open', 'Terminal output'],
        rawModel: {
          primary_activity: 'Coding',
          category: 'coding',
          secondary_activity: ' coding ',
          subject: ' activity-watch ',
          summary: ' Working   on the analysis queue worker. ',
          confidence: 0.87,
          evidence: ['VS Code is open', 'Terminal output', 'VS Code is open'],
        },
        createdAt: expect.any(String),
      },
    ]);

    expect(samplesRepository.getById('sample-pending-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'success',
        analysisAttempts: 1,
        errorMessage: null,
      }),
    );
    expect(samplesRepository.getById('sample-skipped-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'pending',
      }),
    );
    expect(samplesRepository.getById('sample-success-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'success',
      }),
    );
  });

  it('retries failed analyses up to three attempts and then stops scheduling them', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-retry-1',
      capturedAt: '2026-03-12T11:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-retry-1.png',
      imageSha256: 'retry-sha-1',
      frontmostApp: 'Code',
      windowTitle: 'retry.ts',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T11:00:01.000Z',
      updatedAt: '2026-03-12T11:00:01.000Z',
    });

    const provider = {
      analyzeScreenshot: vi.fn(async () => {
        throw new Error('vision request timed out');
      }),
    };

    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
      }),
    ).resolves.toEqual({
      processedSampleIds: [],
    });
    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
      }),
    ).resolves.toEqual({
      processedSampleIds: [],
    });
    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
      }),
    ).resolves.toEqual({
      processedSampleIds: [],
    });
    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
      }),
    ).resolves.toEqual({
      processedSampleIds: [],
    });

    expect(provider.analyzeScreenshot).toHaveBeenCalledTimes(3);
    expect(activitiesRepository.listByDay('2026-03-12')).toEqual([]);
    expect(samplesRepository.getById('sample-retry-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'failed',
        analysisAttempts: 3,
        errorMessage: 'vision request timed out',
      }),
    );
  });
});
