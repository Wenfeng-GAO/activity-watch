import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ScreenshotAnalysisProviderInput } from '../../src/lib/analysis/provider';
import { createActivitiesRepository } from '../../src/lib/storage/activities-repository';
import { openDatabase } from '../../src/lib/storage/db';
import { createSamplesRepository } from '../../src/lib/storage/samples-repository';
import { processPendingAnalyses } from '../../src/main/analysis-queue';

describe('analysis pipeline integration', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];
  const tempDirs: string[] = [];

  afterEach(async () => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }

    await Promise.all(
      tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
    );
  });

  it('covers pending sample selection through persisted activity output', async () => {
    const workspaceDir = await mkdtemp(
      path.join(tmpdir(), 'aw-analysis-pipeline-'),
    );
    tempDirs.push(workspaceDir);

    const screenshotPath = path.join(
      workspaceDir,
      'screenshots',
      '2026-03-13T08-00-00.000Z.png',
    );
    const db = openDatabase(
      path.join(workspaceDir, 'data', 'activity-watch.sqlite'),
    );
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-pending-1',
      capturedAt: '2026-03-13T08:00:00.000Z',
      imagePath: screenshotPath,
      imageSha256: 'analysis-sha-1',
      frontmostApp: 'Code',
      windowTitle: 'analysis-pipeline.test.ts',
      captureSource: 'scheduler',
      createdAt: '2026-03-13T08:00:05.000Z',
      updatedAt: '2026-03-13T08:00:05.000Z',
    });
    samplesRepository.insertSkippedSample({
      id: 'sample-skipped-1',
      capturedAt: '2026-03-13T08:01:00.000Z',
      frontmostApp: '1Password',
      windowTitle: 'Vault',
      captureSource: 'scheduler',
      skipReason: 'excluded-app',
      createdAt: '2026-03-13T08:01:05.000Z',
      updatedAt: '2026-03-13T08:01:05.000Z',
    });
    samplesRepository.insertCapturedSample({
      id: 'sample-failed-exhausted-1',
      capturedAt: '2026-03-13T08:02:00.000Z',
      imagePath: path.join(
        workspaceDir,
        'screenshots',
        '2026-03-13T08-02-00.000Z.png',
      ),
      imageSha256: 'analysis-sha-2',
      frontmostApp: 'Terminal',
      windowTitle: 'retry exhausted',
      captureSource: 'scheduler',
      createdAt: '2026-03-13T08:02:05.000Z',
      updatedAt: '2026-03-13T08:02:05.000Z',
    });
    samplesRepository.update('sample-failed-exhausted-1', {
      analysisStatus: 'failed',
      analysisAttempts: 3,
      analysisLastFailedAt: '2026-03-13T08:02:10.000Z',
      analysisNextRetryAt: null,
      errorMessage: 'provider timeout',
      updatedAt: '2026-03-13T08:02:10.000Z',
    });

    const providerInput: ScreenshotAnalysisProviderInput = {
      system: 'Return JSON only.',
      user: 'Frontmost app: Code',
      screenshot: {
        path: screenshotPath,
        mediaType: 'image/png',
        bytes: Buffer.from('analysis-image'),
      },
      context: {
        capturedAt: '2026-03-13T08:00:00.000Z',
        frontmostApp: 'Code',
        windowTitle: 'analysis-pipeline.test.ts',
      },
    };
    const buildProviderInput = vi.fn(async () => providerInput);
    const provider = {
      analyzeScreenshot: vi.fn(async () => ({
        provider: 'openai-compatible',
        model: 'gpt-4.1-mini',
        rawText: JSON.stringify({
          primary_activity: 'Code review',
          category: 'review',
          secondary_activity: ' reviewing tests ',
          subject: 'analysis pipeline',
          summary: ' Locking the main analysis workflow. ',
          confidence: 0.93,
          evidence: ['Vitest integration test', 'SQLite repositories'],
        }),
      })),
    };

    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
        buildProviderInput,
        createActivityId: () => 'activity-analysis-1',
        now: () => new Date('2026-03-13T08:05:00.000Z'),
      }),
    ).resolves.toEqual({
      processedSampleIds: ['sample-pending-1'],
    });

    expect(buildProviderInput).toHaveBeenCalledWith({
      screenshotPath,
      capturedAt: '2026-03-13T08:00:00.000Z',
      frontmostApp: 'Code',
      windowTitle: 'analysis-pipeline.test.ts',
    });
    expect(provider.analyzeScreenshot).toHaveBeenCalledTimes(1);
    expect(provider.analyzeScreenshot).toHaveBeenCalledWith(providerInput);
    expect(activitiesRepository.listByDay('2026-03-13')).toEqual([
      expect.objectContaining({
        id: 'activity-analysis-1',
        sampleId: 'sample-pending-1',
        capturedAt: '2026-03-13T08:00:00.000Z',
        category: 'review',
        subject: 'analysis pipeline',
        summary: 'Locking the main analysis workflow.',
        confidence: 0.93,
        evidence: ['Vitest integration test', 'SQLite repositories'],
        rawModel: {
          primary_activity: 'Code review',
          category: 'review',
          secondary_activity: ' reviewing tests ',
          subject: 'analysis pipeline',
          summary: ' Locking the main analysis workflow. ',
          confidence: 0.93,
          evidence: ['Vitest integration test', 'SQLite repositories'],
        },
      }),
    ]);
    expect(samplesRepository.getById('sample-pending-1')).toEqual(
      expect.objectContaining({
        status: 'captured',
        analysisStatus: 'success',
        analysisAttempts: 1,
        analysisLastFailedAt: null,
        analysisNextRetryAt: null,
        errorMessage: null,
      }),
    );
    expect(samplesRepository.getById('sample-skipped-1')).toEqual(
      expect.objectContaining({
        status: 'skipped',
        analysisStatus: 'pending',
        analysisAttempts: 0,
      }),
    );
    expect(samplesRepository.getById('sample-failed-exhausted-1')).toEqual(
      expect.objectContaining({
        status: 'captured',
        analysisStatus: 'failed',
        analysisAttempts: 3,
        errorMessage: 'provider timeout',
      }),
    );
  });
});
