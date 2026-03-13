import { afterEach, describe, expect, it, vi } from 'vitest';

import { createActivitiesRepository } from '../../../src/lib/storage/activities-repository.js';
import { createDailySummariesRepository } from '../../../src/lib/storage/daily-summaries-repository.js';
import { openDatabase } from '../../../src/lib/storage/db.js';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository.js';
import {
  createActivityWatchManualSummaryAction,
  createActivityWatchRuntimeStateController,
  createActivityWatchSummaryWriterService,
} from '../../../src/main/index.js';
import type { TrayActionItem } from '../../../src/main/tray.js';
import { createTrayMenuModel } from '../../../src/main/tray.js';

describe('manual summary action', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];

  afterEach(() => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }
  });

  it('lets the tray Generate Summary Now action use the shared summary writer service for today and restore summary runtime state', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);

    insertActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-manual-summary-1',
      activityId: 'activity-manual-summary-1',
      capturedAt: '2026-03-13T01:00:00.000Z',
      createdAt: '2026-03-13T01:00:05.000Z',
      category: 'coding',
      subject: 'manual-summary',
      summary: 'Testing manual summary generation.',
    });

    const writeSummaryFile = vi.fn(async ({ summariesDir, day }) => {
      return `${summariesDir}/${day}.md`;
    });
    const runtimeState = createActivityWatchRuntimeStateController({
      kind: 'degraded',
      reason: 'summary-failures',
    });
    const summaryWriter = createActivityWatchSummaryWriterService({
      activitiesRepository,
      dailySummariesRepository,
      summariesDir: '/tmp/summaries',
      writeSummaryFile,
      now: () => new Date('2026-03-13T21:30:00.000Z'),
    });
    const manualSummary = createActivityWatchManualSummaryAction({
      summaryWriter,
      runtimeState,
      now: () => new Date(2026, 2, 13, 21, 30, 0, 0),
    });
    const trayMenu = createTrayMenuModel({
      stateLabel: 'Running',
      nextCaptureLabel: 'Next capture at 21:35',
      todaySampleCount: 1,
      todayAnalyzedCount: 1,
      handlers: {
        generateSummary: () => manualSummary.generateSummaryNow(),
      },
    });

    const generateSummaryItem = trayMenu.find(
      (item): item is TrayActionItem => item.id === 'action.generateSummary',
    );

    if (!generateSummaryItem) {
      throw new Error('expected Generate Summary Now tray action');
    }

    await expect(generateSummaryItem.onSelect()).resolves.toEqual({
      day: '2026-03-13',
      summaryId: 'summary-2026-03-13',
      markdownPath: '/tmp/summaries/2026-03-13.md',
      inputSampleCount: 1,
    });

    expect(writeSummaryFile).toHaveBeenCalledWith({
      summariesDir: '/tmp/summaries',
      day: '2026-03-13',
      markdown: expect.stringContaining('# Daily Summary: 2026-03-13'),
    });
    expect(dailySummariesRepository.getByDay('2026-03-13')).toEqual({
      id: 'summary-2026-03-13',
      day: '2026-03-13',
      markdownPath: '/tmp/summaries/2026-03-13.md',
      status: 'success',
      generatedAt: '2026-03-13T21:30:00.000Z',
      inputSampleCount: 1,
      rawModel: null,
    });
    expect(runtimeState.getState()).toEqual({ kind: 'running' });
  });

  it('marks runtime state as degraded when manual summary generation fails', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);

    insertActivity({
      samplesRepository,
      activitiesRepository,
      sampleId: 'sample-manual-summary-failed',
      activityId: 'activity-manual-summary-failed',
      capturedAt: '2026-03-13T02:00:00.000Z',
      createdAt: '2026-03-13T02:00:05.000Z',
      category: 'writing',
      subject: 'manual-summary',
      summary: 'Forcing a summary writer failure.',
    });

    const runtimeState = createActivityWatchRuntimeStateController({
      kind: 'running',
    });
    const summaryWriter = createActivityWatchSummaryWriterService({
      activitiesRepository,
      dailySummariesRepository,
      summariesDir: '/tmp/summaries',
      writeSummaryFile: vi.fn(async () => {
        throw new Error('disk full');
      }),
      now: () => new Date('2026-03-13T22:00:00.000Z'),
    });
    const manualSummary = createActivityWatchManualSummaryAction({
      summaryWriter,
      runtimeState,
      now: () => new Date(2026, 2, 13, 22, 0, 0, 0),
    });

    await expect(manualSummary.generateSummaryNow()).rejects.toThrow('disk full');

    expect(dailySummariesRepository.getByDay('2026-03-13')).toEqual({
      id: 'summary-2026-03-13',
      day: '2026-03-13',
      markdownPath: null,
      status: 'failed',
      generatedAt: null,
      inputSampleCount: 1,
      rawModel: null,
    });
    expect(runtimeState.getState()).toEqual({
      kind: 'degraded',
      reason: 'summary-failures',
    });
  });
});

type InsertActivityInput = {
  samplesRepository: ReturnType<typeof createSamplesRepository>;
  activitiesRepository: ReturnType<typeof createActivitiesRepository>;
  sampleId: string;
  activityId: string;
  capturedAt: string;
  createdAt: string;
  category: 'coding' | 'writing';
  subject: string;
  summary: string;
};

function insertActivity(input: InsertActivityInput): void {
  input.samplesRepository.insertCapturedSample({
    id: input.sampleId,
    capturedAt: input.capturedAt,
    imagePath: '/tmp/screenshots/manual-summary.png',
    imageSha256: `${input.sampleId}-sha`,
    frontmostApp: 'Activity Watch',
    windowTitle: 'Manual Summary',
    captureSource: 'scheduled',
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
