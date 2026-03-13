import { afterEach, describe, expect, it, vi } from 'vitest';

import { createActivitiesRepository } from '../../../src/lib/storage/activities-repository';
import { createDailySummariesRepository } from '../../../src/lib/storage/daily-summaries-repository';
import { openDatabase } from '../../../src/lib/storage/db';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository';
import {
  createActivityWatchRuntimeStateController,
  createActivityWatchSummaryWriterService,
} from '../../../src/main/index.js';

describe('activity watch summary writer service', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];

  afterEach(() => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }
  });

  it('loads one day of activities, writes markdown, and creates a success summary row', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);

    insertActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-summary-1',
      activityId: 'activity-summary-1',
      capturedAt: '2026-03-12T09:00:00.000Z',
      createdAt: '2026-03-12T09:00:05.000Z',
      category: 'coding',
      subject: 'activity-watch',
      summary: 'Working on the summary writer service.',
    });
    insertActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-summary-2',
      activityId: 'activity-summary-2',
      capturedAt: '2026-03-12T09:10:00.000Z',
      createdAt: '2026-03-12T09:10:05.000Z',
      category: 'coding',
      subject: 'activity-watch',
      summary: 'Still working on the summary writer service.',
    });
    insertActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-summary-next-day',
      activityId: 'activity-summary-next-day',
      capturedAt: '2026-03-13T09:00:00.000Z',
      createdAt: '2026-03-13T09:00:05.000Z',
      category: 'reading',
      subject: 'next-story',
      summary: 'Reading the next story.',
    });

    const writeSummaryFile = vi.fn(async ({ summariesDir, day, markdown }) => {
      expect(summariesDir).toBe('/tmp/summaries');
      expect(day).toBe('2026-03-12');
      expect(markdown).toContain('# Daily Summary: 2026-03-12');
      expect(markdown).toContain('- Activity segments: 1');
      expect(markdown).toContain('- Samples analyzed: 2');
      expect(markdown).toContain('- Coding: 20 minutes');
      return `${summariesDir}/${day}.md`;
    });
    const notifications = {
      notifySummarySuccess: vi.fn(),
      notifyCriticalFailure: vi.fn(),
    };
    const service = createActivityWatchSummaryWriterService({
      activitiesRepository,
      dailySummariesRepository,
      notifications,
      summariesDir: '/tmp/summaries',
      writeSummaryFile,
      now: () => new Date('2026-03-12T21:30:00.000Z'),
    });

    await expect(
      service.writeDailySummary({ day: '2026-03-12' }),
    ).resolves.toEqual({
      day: '2026-03-12',
      summaryId: 'summary-2026-03-12',
      markdownPath: '/tmp/summaries/2026-03-12.md',
      inputSampleCount: 2,
    });

    expect(writeSummaryFile).toHaveBeenCalledTimes(1);
    expect(notifications.notifySummarySuccess).toHaveBeenCalledWith({
      day: '2026-03-12',
      inputSampleCount: 2,
      markdownPath: '/tmp/summaries/2026-03-12.md',
    });
    expect(notifications.notifyCriticalFailure).not.toHaveBeenCalled();
    expect(dailySummariesRepository.getByDay('2026-03-12')).toEqual({
      id: 'summary-2026-03-12',
      day: '2026-03-12',
      markdownPath: '/tmp/summaries/2026-03-12.md',
      status: 'success',
      generatedAt: '2026-03-12T21:30:00.000Z',
      inputSampleCount: 2,
      rawModel: null,
    });
  });

  it('reuses the existing summary row when the same day is generated again', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);

    insertActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-summary-existing',
      activityId: 'activity-summary-existing',
      capturedAt: '2026-03-12T10:00:00.000Z',
      createdAt: '2026-03-12T10:00:05.000Z',
      category: 'review',
      subject: 'summary-writer',
      summary: 'Reviewing the summary writer implementation.',
    });

    dailySummariesRepository.create({
      id: 'existing-summary-row',
      day: '2026-03-12',
      status: 'failed',
      inputSampleCount: 99,
    });

    const service = createActivityWatchSummaryWriterService({
      activitiesRepository,
      dailySummariesRepository,
      summariesDir: '/tmp/summaries',
      writeSummaryFile: vi.fn(async ({ summariesDir, day }) => {
        return `${summariesDir}/${day}.md`;
      }),
      now: () => new Date('2026-03-12T22:00:00.000Z'),
    });

    await expect(
      service.writeDailySummary({ day: '2026-03-12' }),
    ).resolves.toEqual({
      day: '2026-03-12',
      summaryId: 'existing-summary-row',
      markdownPath: '/tmp/summaries/2026-03-12.md',
      inputSampleCount: 1,
    });

    expect(dailySummariesRepository.getByDay('2026-03-12')).toEqual({
      id: 'existing-summary-row',
      day: '2026-03-12',
      markdownPath: '/tmp/summaries/2026-03-12.md',
      status: 'success',
      generatedAt: '2026-03-12T22:00:00.000Z',
      inputSampleCount: 1,
      rawModel: null,
    });

    const rowCount = db
      .prepare('SELECT COUNT(*) AS count FROM daily_summaries WHERE day = ?')
      .get('2026-03-12') as { count: number };

    expect(rowCount.count).toBe(1);
  });

  it('marks the summary row as failed when the markdown file cannot be written', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);

    insertActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-summary-failed',
      activityId: 'activity-summary-failed',
      capturedAt: '2026-03-12T11:00:00.000Z',
      createdAt: '2026-03-12T11:00:05.000Z',
      category: 'writing',
      subject: 'postmortem',
      summary: 'Writing the summary failure notes.',
    });
    const notifications = {
      notifySummarySuccess: vi.fn(),
      notifyCriticalFailure: vi.fn(),
    };
    const service = createActivityWatchSummaryWriterService({
      activitiesRepository,
      dailySummariesRepository,
      notifications,
      summariesDir: '/tmp/summaries',
      writeSummaryFile: vi.fn(async () => {
        throw new Error('disk full');
      }),
      now: () => new Date('2026-03-12T22:30:00.000Z'),
    });

    await expect(
      service.writeDailySummary({ day: '2026-03-12' }),
    ).rejects.toThrow('disk full');

    expect(dailySummariesRepository.getByDay('2026-03-12')).toEqual({
      id: 'summary-2026-03-12',
      day: '2026-03-12',
      markdownPath: null,
      status: 'failed',
      generatedAt: null,
      inputSampleCount: 1,
      rawModel: null,
    });

    expect(notifications.notifySummarySuccess).not.toHaveBeenCalled();
    expect(notifications.notifyCriticalFailure).toHaveBeenCalledWith({
      title: 'Daily Summary Failed',
      context: 'Summary generation failed for 2026-03-12.',
      error: expect.any(Error),
    });
  });

  it('does not let notification delivery failures change a successful summary result', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);

    insertActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-summary-notification',
      activityId: 'activity-summary-notification',
      capturedAt: '2026-03-12T12:00:00.000Z',
      createdAt: '2026-03-12T12:00:05.000Z',
      category: 'coding',
      subject: 'notifications',
      summary: 'Adding summary notifications.',
    });

    const service = createActivityWatchSummaryWriterService({
      activitiesRepository,
      dailySummariesRepository,
      notifications: {
        notifySummarySuccess: vi.fn(() => {
          throw new Error('notifications unavailable');
        }),
        notifyCriticalFailure: vi.fn(),
      },
      summariesDir: '/tmp/summaries',
      writeSummaryFile: vi.fn(async ({ summariesDir, day }) => {
        return `${summariesDir}/${day}.md`;
      }),
      now: () => new Date('2026-03-12T23:00:00.000Z'),
    });

    await expect(
      service.writeDailySummary({ day: '2026-03-12' }),
    ).resolves.toEqual({
      day: '2026-03-12',
      summaryId: 'summary-2026-03-12',
      markdownPath: '/tmp/summaries/2026-03-12.md',
      inputSampleCount: 1,
    });
  });

  it('logs summary failures, exposes them through runtime state, and restores that state after a later success', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);

    insertActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-summary-runtime-state',
      activityId: 'activity-summary-runtime-state',
      capturedAt: '2026-03-12T13:00:00.000Z',
      createdAt: '2026-03-12T13:00:05.000Z',
      category: 'coding',
      subject: 'summary-runtime-state',
      summary: 'Making summary failures visible.',
    });

    const logger = {
      log: vi.fn(async () => {}),
    };
    const runtimeState = createActivityWatchRuntimeStateController({
      kind: 'running',
    });
    let shouldFail = true;
    const service = createActivityWatchSummaryWriterService({
      activitiesRepository,
      dailySummariesRepository,
      logger,
      runtimeState,
      summariesDir: '/tmp/summaries',
      writeSummaryFile: vi.fn(async ({ summariesDir, day }) => {
        if (shouldFail) {
          throw new Error('disk full');
        }

        return `${summariesDir}/${day}.md`;
      }),
      now: () => new Date('2026-03-12T23:30:00.000Z'),
    });

    await expect(
      service.writeDailySummary({ day: '2026-03-12' }),
    ).rejects.toThrow('disk full');

    expect(logger.log).toHaveBeenCalledWith(
      '[summary-writer] Summary generation failed for 2026-03-12: disk full',
    );
    expect(runtimeState.getState()).toEqual({
      kind: 'degraded',
      reason: 'summary-failures',
    });

    shouldFail = false;

    await expect(
      service.writeDailySummary({ day: '2026-03-12' }),
    ).resolves.toEqual({
      day: '2026-03-12',
      summaryId: 'summary-2026-03-12',
      markdownPath: '/tmp/summaries/2026-03-12.md',
      inputSampleCount: 1,
    });

    expect(runtimeState.getState()).toEqual({ kind: 'running' });
  });
});

type InsertActivityInput = {
  samplesRepository: ReturnType<typeof createSamplesRepository>;
  activitiesRepository: ReturnType<typeof createActivitiesRepository>;
  sampleId: string;
  activityId: string;
  capturedAt: string;
  createdAt: string;
  category: 'coding' | 'reading' | 'writing' | 'review';
  subject: string;
  summary: string;
};

function insertActivity(input: InsertActivityInput): void {
  input.samplesRepository.insertCapturedSample({
    id: input.sampleId,
    capturedAt: input.capturedAt,
    imagePath: `/tmp/screenshots/${input.sampleId}.png`,
    imageSha256: `${input.sampleId}-sha`,
    frontmostApp: 'Code',
    windowTitle: input.subject,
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
