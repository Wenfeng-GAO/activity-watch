import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createActivitiesRepository } from '../../src/lib/storage/activities-repository';
import { openDatabase } from '../../src/lib/storage/db';
import { createDailySummariesRepository } from '../../src/lib/storage/daily-summaries-repository';
import { createSamplesRepository } from '../../src/lib/storage/samples-repository';
import { processPendingAnalyses } from '../../src/main/analysis-queue';
import { persistCaptureResult } from '../../src/main/capture';
import type { ScreenshotAnalysisProviderInput } from '../../src/lib/analysis/provider';
import { createActivityWatchSummaryWriterService } from '../../src/main/summary-writer.js';

describe('daily workflow integration', () => {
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

  it('creates a sample, persists an activity, and writes a markdown summary using temp storage', async () => {
    const workspaceDir = await mkdtemp(
      path.join(tmpdir(), 'aw-daily-workflow-'),
    );
    tempDirs.push(workspaceDir);

    const databasePath = path.join(workspaceDir, 'data', 'activity-watch.sqlite');
    const summariesDir = path.join(workspaceDir, 'summaries');
    const screenshotPath = path.join(
      workspaceDir,
      'screenshots',
      '2026-03-12T09-00-00.000Z.png',
    );
    const db = openDatabase(databasePath);
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);

    persistCaptureResult(samplesRepository, {
      status: 'captured',
      id: 'sample-workflow-1',
      capturedAt: '2026-03-12T09:00:00.000Z',
      imagePath: screenshotPath,
      imageSha256: 'workflow-sha-1',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T09:00:05.000Z',
      updatedAt: '2026-03-12T09:00:05.000Z',
    });

    const provider = {
      analyzeScreenshot: vi.fn(async () => ({
        provider: 'openai-compatible',
        model: 'gpt-4.1-mini',
        rawText: JSON.stringify({
          primary_activity: 'Coding',
          category: 'coding',
          secondary_activity: null,
          subject: 'activity-watch',
          summary: 'Implementing the end-to-end local workflow.',
          confidence: 0.91,
          evidence: ['VS Code editor', 'Terminal running tests'],
        }),
      })),
    };
    const providerInput: ScreenshotAnalysisProviderInput = {
      system: 'Return JSON only.',
      user: 'Frontmost app: Code',
      screenshot: {
        path: screenshotPath,
        mediaType: 'image/png',
        bytes: Buffer.from('workflow-image'),
      },
      context: {
        capturedAt: '2026-03-12T09:00:00.000Z',
        frontmostApp: 'Code',
        windowTitle: 'activity-watch',
      },
    };
    const buildProviderInput = vi.fn(async () => providerInput);

    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
        createActivityId: () => 'activity-workflow-1',
        buildProviderInput,
      }),
    ).resolves.toEqual({
      processedSampleIds: ['sample-workflow-1'],
    });

    const summaryWriter = createActivityWatchSummaryWriterService({
      activitiesRepository,
      dailySummariesRepository,
      summariesDir,
      now: () => new Date('2026-03-12T21:30:00.000Z'),
    });
    const summaryResult = await summaryWriter.writeDailySummary({
      day: '2026-03-12',
    });

    expect(existsSync(databasePath)).toBe(true);
    expect(existsSync(summaryResult.markdownPath)).toBe(true);
    expect(buildProviderInput).toHaveBeenCalledWith({
      screenshotPath,
      capturedAt: '2026-03-12T09:00:00.000Z',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch',
    });
    expect(provider.analyzeScreenshot).toHaveBeenCalledWith(providerInput);
    expect(samplesRepository.getById('sample-workflow-1')).toEqual(
      expect.objectContaining({
        id: 'sample-workflow-1',
        status: 'captured',
        analysisStatus: 'success',
        analysisAttempts: 1,
      }),
    );
    expect(activitiesRepository.listByDay('2026-03-12')).toEqual([
      expect.objectContaining({
        id: 'activity-workflow-1',
        sampleId: 'sample-workflow-1',
        capturedAt: '2026-03-12T09:00:00.000Z',
        category: 'coding',
        subject: 'activity-watch',
        summary: 'Implementing the end-to-end local workflow.',
        confidence: 0.91,
      }),
    ]);
    expect(summaryResult).toEqual({
      day: '2026-03-12',
      summaryId: 'summary-2026-03-12',
      markdownPath: path.join(summariesDir, '2026-03-12.md'),
      inputSampleCount: 1,
    });
    expect(dailySummariesRepository.getByDay('2026-03-12')).toEqual({
      id: 'summary-2026-03-12',
      day: '2026-03-12',
      markdownPath: path.join(summariesDir, '2026-03-12.md'),
      status: 'success',
      generatedAt: '2026-03-12T21:30:00.000Z',
      inputSampleCount: 1,
      rawModel: null,
    });

    const markdown = await readFile(summaryResult.markdownPath, 'utf8');

    expect(markdown).toContain('# Daily Summary: 2026-03-12');
    expect(markdown).toContain('- Activity segments: 1');
    expect(markdown).toContain('- Samples analyzed: 1');
    expect(markdown).toContain('- 09:00 UTC | Coding | activity-watch | 1 sample');
    expect(markdown).toContain('- Coding: 10 minutes');
  });
});
