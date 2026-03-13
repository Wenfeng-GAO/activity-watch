import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { createActivitiesRepository } from '../../src/lib/storage/activities-repository.js';
import { openDatabase } from '../../src/lib/storage/db.js';
import { createDailySummariesRepository } from '../../src/lib/storage/daily-summaries-repository.js';
import { createSamplesRepository } from '../../src/lib/storage/samples-repository.js';
import { createActivityWatchSummaryWriterService } from '../../src/main/summary-writer.js';

describe('summary workflow integration', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];
  const tempDirs: string[] = [];
  const originalTimeZone = process.env.TZ;

  afterEach(async () => {
    process.env.TZ = originalTimeZone;

    for (const db of openDatabases.splice(0)) {
      db.close();
    }

    await Promise.all(
      tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
    );
  });

  it('writes one local-day summary and updates the existing summary row', async () => {
    process.env.TZ = 'Asia/Shanghai';

    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const workspaceDir = await mkdtemp(
      path.join(tmpdir(), 'aw-summary-workflow-'),
    );
    tempDirs.push(workspaceDir);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);
    const summariesDir = path.join(workspaceDir, 'summaries');

    insertSuccessfulActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-previous-local-day',
      activityId: 'activity-previous-local-day',
      capturedAt: new Date(2026, 2, 12, 23, 50, 0, 0).toISOString(),
      createdAt: new Date(2026, 2, 12, 23, 50, 5, 0).toISOString(),
      category: 'coding',
      subject: 'previous-local-day',
      summary: 'This should not be included.',
    });
    insertSuccessfulActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-target-morning',
      activityId: 'activity-target-morning',
      capturedAt: new Date(2026, 2, 13, 0, 10, 0, 0).toISOString(),
      createdAt: new Date(2026, 2, 13, 0, 10, 5, 0).toISOString(),
      category: 'coding',
      subject: 'target-morning',
      summary: 'This local-day morning activity should be included.',
    });
    insertSuccessfulActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-target-night',
      activityId: 'activity-target-night',
      capturedAt: new Date(2026, 2, 13, 23, 50, 0, 0).toISOString(),
      createdAt: new Date(2026, 2, 13, 23, 50, 5, 0).toISOString(),
      category: 'reading',
      subject: 'target-night',
      summary: 'This local-day late activity should be included.',
    });
    insertSuccessfulActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-next-local-day',
      activityId: 'activity-next-local-day',
      capturedAt: new Date(2026, 2, 14, 0, 10, 0, 0).toISOString(),
      createdAt: new Date(2026, 2, 14, 0, 10, 5, 0).toISOString(),
      category: 'review',
      subject: 'next-local-day',
      summary: 'This should not be included either.',
    });

    dailySummariesRepository.create({
      id: 'existing-summary-row',
      day: '2026-03-13',
      markdownPath: path.join(workspaceDir, 'stale.md'),
      status: 'failed',
      generatedAt: '2026-03-12T16:00:00.000Z',
      inputSampleCount: 99,
      rawModel: { stale: true },
    });

    const summaryWriter = createActivityWatchSummaryWriterService({
      activitiesRepository,
      dailySummariesRepository,
      summariesDir,
      now: () => new Date('2026-03-13T13:30:00.000Z'),
    });

    await expect(
      summaryWriter.writeDailySummary({ day: '2026-03-13' }),
    ).resolves.toEqual({
      day: '2026-03-13',
      summaryId: 'existing-summary-row',
      markdownPath: path.join(summariesDir, '2026-03-13.md'),
      inputSampleCount: 2,
    });

    expect(dailySummariesRepository.getByDay('2026-03-13')).toEqual({
      id: 'existing-summary-row',
      day: '2026-03-13',
      markdownPath: path.join(summariesDir, '2026-03-13.md'),
      status: 'success',
      generatedAt: '2026-03-13T13:30:00.000Z',
      inputSampleCount: 2,
      rawModel: null,
    });

    const markdown = await readFile(
      path.join(summariesDir, '2026-03-13.md'),
      'utf8',
    );

    expect(markdown).toContain('# Daily Summary: 2026-03-13');
    expect(markdown).toContain('- Activity segments: 2');
    expect(markdown).toContain('- Samples analyzed: 2');
    expect(markdown).toContain('target-morning');
    expect(markdown).toContain('target-night');
    expect(markdown).not.toContain('previous-local-day');
    expect(markdown).not.toContain('next-local-day');
  });
});

type InsertSuccessfulActivityInput = {
  samplesRepository: ReturnType<typeof createSamplesRepository>;
  activitiesRepository: ReturnType<typeof createActivitiesRepository>;
  sampleId: string;
  activityId: string;
  capturedAt: string;
  createdAt: string;
  category: 'coding' | 'reading' | 'review';
  subject: string;
  summary: string;
};

function insertSuccessfulActivity(input: InsertSuccessfulActivityInput): void {
  input.samplesRepository.insertCapturedSample({
    id: input.sampleId,
    capturedAt: input.capturedAt,
    imagePath: `/tmp/screenshots/${input.sampleId}.png`,
    imageSha256: `sha-${input.sampleId}`,
    captureSource: 'scheduler',
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
  });
  input.samplesRepository.update(input.sampleId, {
    analysisStatus: 'success',
    updatedAt: input.createdAt,
  });

  input.activitiesRepository.create({
    id: input.activityId,
    sampleId: input.sampleId,
    primaryActivity: input.category,
    category: input.category,
    secondaryActivity: null,
    subject: input.subject,
    summary: input.summary,
    confidence: 0.9,
    evidence: null,
    rawModel: {
      category: input.category,
      subject: input.subject,
    },
    createdAt: input.createdAt,
  });
}
