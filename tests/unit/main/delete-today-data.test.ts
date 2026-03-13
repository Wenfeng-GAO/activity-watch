import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createActivitiesRepository } from '../../../src/lib/storage/activities-repository.js';
import { openDatabase } from '../../../src/lib/storage/db.js';
import { createDailySummariesRepository } from '../../../src/lib/storage/daily-summaries-repository.js';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository.js';
import {
  createDeleteTodayDataAction,
  createDeleteTodayDataAction as createDeleteTodayDataActionFromIndex,
} from '../../../src/main/index.js';
import type { TrayActionItem } from '../../../src/main/tray.js';
import { createTrayMenuModel } from '../../../src/main/tray.js';

describe('delete today data action', () => {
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

  it('deletes today local-day screenshots, related records, and summary output through one controlled action', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);
    const workspaceDir = await mkdtemp(path.join(tmpdir(), 'aw-delete-today-'));
    tempDirs.push(workspaceDir);

    const todayScreenshotPath = path.join(workspaceDir, 'today-shot.png');
    const otherDayScreenshotPath = path.join(workspaceDir, 'other-shot.png');
    const todaySummaryPath = path.join(workspaceDir, '2026-03-13.md');

    await writeFile(todayScreenshotPath, 'today screenshot');
    await writeFile(otherDayScreenshotPath, 'other screenshot');
    await writeFile(todaySummaryPath, '# 2026-03-13');

    samplesRepository.insertCapturedSample({
      id: 'sample-today-captured',
      capturedAt: '2026-03-13T02:10:00.000Z',
      imagePath: todayScreenshotPath,
      imageSha256: 'today-sha',
      captureSource: 'manual',
      createdAt: '2026-03-13T02:10:05.000Z',
      updatedAt: '2026-03-13T02:10:05.000Z',
    });
    samplesRepository.update('sample-today-captured', {
      analysisStatus: 'success',
      updatedAt: '2026-03-13T02:10:10.000Z',
    });
    samplesRepository.insertSkippedSample({
      id: 'sample-today-skipped',
      capturedAt: '2026-03-13T05:00:00.000Z',
      captureSource: 'scheduler',
      skipReason: 'paused',
      createdAt: '2026-03-13T05:00:05.000Z',
      updatedAt: '2026-03-13T05:00:05.000Z',
    });
    samplesRepository.insertCapturedSample({
      id: 'sample-other-day',
      capturedAt: '2026-03-14T00:30:00.000Z',
      imagePath: otherDayScreenshotPath,
      imageSha256: 'other-sha',
      captureSource: 'manual',
      createdAt: '2026-03-14T00:30:05.000Z',
      updatedAt: '2026-03-14T00:30:05.000Z',
    });
    samplesRepository.update('sample-other-day', {
      analysisStatus: 'success',
      updatedAt: '2026-03-14T00:30:10.000Z',
    });

    activitiesRepository.create({
      id: 'activity-today',
      sampleId: 'sample-today-captured',
      primaryActivity: 'coding',
      category: 'coding',
      secondaryActivity: null,
      subject: 'delete-today',
      summary: 'Will be deleted.',
      confidence: 0.9,
      evidence: null,
      rawModel: { category: 'coding' },
      createdAt: '2026-03-13T02:10:10.000Z',
    });
    activitiesRepository.create({
      id: 'activity-other-day',
      sampleId: 'sample-other-day',
      primaryActivity: 'reading',
      category: 'reading',
      secondaryActivity: null,
      subject: 'keep-data',
      summary: 'Should remain.',
      confidence: 0.8,
      evidence: null,
      rawModel: { category: 'reading' },
      createdAt: '2026-03-14T00:30:10.000Z',
    });

    dailySummariesRepository.create({
      id: 'summary-2026-03-13',
      day: '2026-03-13',
      markdownPath: todaySummaryPath,
      status: 'success',
      generatedAt: '2026-03-13T13:00:00.000Z',
      inputSampleCount: 1,
    });
    dailySummariesRepository.create({
      id: 'summary-2026-03-14',
      day: '2026-03-14',
      markdownPath: path.join(workspaceDir, '2026-03-14.md'),
      status: 'success',
      generatedAt: '2026-03-14T13:00:00.000Z',
      inputSampleCount: 1,
    });

    const logger = { log: vi.fn(async () => {}) };
    const deleteTodayData = createDeleteTodayDataAction({
      samplesRepository,
      activitiesRepository,
      dailySummariesRepository,
      logger,
      now: () => new Date(2026, 2, 13, 21, 30, 0, 0),
    });
    const trayMenu = createTrayMenuModel({
      stateLabel: 'Running',
      nextCaptureLabel: 'Next capture at 21:35',
      todaySampleCount: 2,
      todayAnalyzedCount: 1,
      handlers: {
        deleteTodayData: () => deleteTodayData.deleteTodayData(),
      },
    });

    const deleteTodayDataItem = trayMenu.find(
      (item): item is TrayActionItem => item.id === 'action.deleteTodayData',
    );

    if (!deleteTodayDataItem) {
      throw new Error("expected Delete Today's Data tray action");
    }

    await expect(deleteTodayDataItem.onSelect()).resolves.toEqual({
      day: '2026-03-13',
      deletedSampleIds: ['sample-today-captured', 'sample-today-skipped'],
      deletedActivityCount: 1,
      deletedSummaryId: 'summary-2026-03-13',
      deletedScreenshotPaths: [todayScreenshotPath],
      deletedSummaryPath: todaySummaryPath,
    });

    expect(existsSync(todayScreenshotPath)).toBe(false);
    expect(existsSync(otherDayScreenshotPath)).toBe(true);
    expect(existsSync(todaySummaryPath)).toBe(false);
    expect(samplesRepository.getById('sample-today-captured')).toBeNull();
    expect(samplesRepository.getById('sample-today-skipped')).toBeNull();
    expect(samplesRepository.getById('sample-other-day')).toMatchObject({
      id: 'sample-other-day',
      imagePath: otherDayScreenshotPath,
    });
    expect(activitiesRepository.listByDay('2026-03-13')).toEqual([]);
    expect(activitiesRepository.listByDay('2026-03-14')).toEqual([
      expect.objectContaining({
        id: 'activity-other-day',
      }),
    ]);
    expect(dailySummariesRepository.getByDay('2026-03-13')).toBeNull();
    expect(dailySummariesRepository.getByDay('2026-03-14')).toEqual(
      expect.objectContaining({
        id: 'summary-2026-03-14',
      }),
    );
    expect(logger.log).toHaveBeenCalledWith(
      '[delete-today-data] day=2026-03-13 samples=2 activities=1 summary=summary-2026-03-13 screenshots=1',
    );
  });

  it('tolerates missing files and re-exports the public contract', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-today-missing-file',
      capturedAt: '2026-03-13T03:00:00.000Z',
      imagePath: '/tmp/activity-watch/missing-shot.png',
      imageSha256: 'missing-sha',
      captureSource: 'manual',
      createdAt: '2026-03-13T03:00:05.000Z',
      updatedAt: '2026-03-13T03:00:05.000Z',
    });

    dailySummariesRepository.create({
      id: 'summary-2026-03-13',
      day: '2026-03-13',
      markdownPath: '/tmp/activity-watch/missing-summary.md',
      status: 'success',
    });

    const deleteTodayData = createDeleteTodayDataAction({
      samplesRepository,
      activitiesRepository,
      dailySummariesRepository,
      now: () => new Date(2026, 2, 13, 8, 0, 0, 0),
    });

    await expect(deleteTodayData.deleteTodayData()).resolves.toEqual({
      day: '2026-03-13',
      deletedSampleIds: ['sample-today-missing-file'],
      deletedActivityCount: 0,
      deletedSummaryId: 'summary-2026-03-13',
      deletedScreenshotPaths: ['/tmp/activity-watch/missing-shot.png'],
      deletedSummaryPath: '/tmp/activity-watch/missing-summary.md',
    });
    expect(createDeleteTodayDataActionFromIndex).toBe(createDeleteTodayDataAction);
  });
});
