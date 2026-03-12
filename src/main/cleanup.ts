import { unlink } from 'node:fs/promises';

import type { SamplesRepository } from '../lib/storage/samples-repository.js';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export type DeleteScreenshotFile = (imagePath: string) => Promise<void>;

export interface ScreenshotCleanupDependencies {
  samplesRepository: Pick<
    SamplesRepository,
    'listCapturedWithScreenshots' | 'update'
  >;
  retentionDays: number;
  now?: () => Date;
  deleteFile?: DeleteScreenshotFile;
}

export interface ScreenshotCleanupResult {
  deletedSampleIds: string[];
}

export function shouldDeleteScreenshot(
  capturedAt: Date,
  now: Date,
  retentionDays: number,
): boolean {
  return now.getTime() - capturedAt.getTime() > retentionDays * MILLISECONDS_PER_DAY;
}

export async function runScreenshotCleanup(
  dependencies: ScreenshotCleanupDependencies,
): Promise<ScreenshotCleanupResult> {
  const now = dependencies.now ?? (() => new Date());
  const deleteFile = dependencies.deleteFile ?? unlink;
  const currentTime = now();
  const deletedSampleIds: string[] = [];

  for (const sample of dependencies.samplesRepository.listCapturedWithScreenshots()) {
    if (
      sample.imagePath === null ||
      !shouldDeleteScreenshot(
        new Date(sample.capturedAt),
        currentTime,
        dependencies.retentionDays,
      )
    ) {
      continue;
    }

    await deleteScreenshotFile(deleteFile, sample.imagePath);
    dependencies.samplesRepository.update(sample.id, {
      status: 'deleted',
      imagePath: null,
      updatedAt: currentTime.toISOString(),
    });
    deletedSampleIds.push(sample.id);
  }

  return { deletedSampleIds };
}

async function deleteScreenshotFile(
  deleteFile: DeleteScreenshotFile,
  imagePath: string,
): Promise<void> {
  try {
    await deleteFile(imagePath);
  } catch (error) {
    if (isFileMissingError(error)) {
      return;
    }

    throw error;
  }
}

function isFileMissingError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}
