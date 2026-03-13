import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  runScreenshotCleanup as runScreenshotCleanupFromIndex,
  shouldDeleteScreenshot as shouldDeleteScreenshotFromIndex,
} from '../../../src/main/index.js';
import { openDatabase } from '../../../src/lib/storage/db';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository';
import {
  runScreenshotCleanup,
  shouldDeleteScreenshot,
} from '../../../src/main/cleanup';

describe('cleanup policy', () => {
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

  it('marks screenshots older than the retention window for deletion', () => {
    const now = new Date('2026-03-12T12:00:00.000Z');
    const capturedAt = new Date('2026-03-05T11:59:59.000Z');

    expect(shouldDeleteScreenshot(capturedAt, now, 7)).toBe(true);
  });

  it('keeps screenshots that are still inside the retention window', () => {
    const now = new Date('2026-03-12T12:00:00.000Z');
    const capturedAt = new Date('2026-03-05T12:00:01.000Z');

    expect(shouldDeleteScreenshot(capturedAt, now, 7)).toBe(false);
  });

  it('deletes expired screenshots from disk and marks samples as deleted', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const repository = createSamplesRepository(db);
    const workspaceDir = await mkdtemp(path.join(tmpdir(), 'aw-cleanup-'));
    tempDirs.push(workspaceDir);

    const expiredScreenshotPath = path.join(workspaceDir, 'expired.png');
    const retainedScreenshotPath = path.join(workspaceDir, 'retained.png');

    await writeFile(expiredScreenshotPath, 'expired screenshot');
    await writeFile(retainedScreenshotPath, 'retained screenshot');

    repository.insertCapturedSample({
      id: 'sample-expired-1',
      capturedAt: '2026-03-05T11:59:59.000Z',
      imagePath: expiredScreenshotPath,
      imageSha256: 'expired-sha',
      captureSource: 'scheduler',
      createdAt: '2026-03-05T12:00:00.000Z',
      updatedAt: '2026-03-05T12:00:00.000Z',
    });
    repository.insertCapturedSample({
      id: 'sample-retained-1',
      capturedAt: '2026-03-05T12:00:01.000Z',
      imagePath: retainedScreenshotPath,
      imageSha256: 'retained-sha',
      captureSource: 'scheduler',
      createdAt: '2026-03-05T12:00:00.000Z',
      updatedAt: '2026-03-05T12:00:00.000Z',
    });

    const result = await runScreenshotCleanup({
      samplesRepository: repository,
      now: () => new Date('2026-03-12T12:00:00.000Z'),
      retentionDays: 7,
    });

    expect(result).toEqual({
      deletedSampleIds: ['sample-expired-1'],
    });
    expect(existsSync(expiredScreenshotPath)).toBe(false);
    expect(existsSync(retainedScreenshotPath)).toBe(true);
    expect(repository.getById('sample-expired-1')).toMatchObject({
      id: 'sample-expired-1',
      status: 'deleted',
      imagePath: null,
      updatedAt: '2026-03-12T12:00:00.000Z',
    });
    expect(repository.getById('sample-retained-1')).toMatchObject({
      id: 'sample-retained-1',
      status: 'captured',
      imagePath: retainedScreenshotPath,
      updatedAt: '2026-03-05T12:00:00.000Z',
    });
  });

  it('re-exports the cleanup contract from the public main-process surface', () => {
    expect(shouldDeleteScreenshotFromIndex).toBe(shouldDeleteScreenshot);
    expect(runScreenshotCleanupFromIndex).toBe(runScreenshotCleanup);
  });
});
