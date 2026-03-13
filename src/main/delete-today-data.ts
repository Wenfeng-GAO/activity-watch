import { unlink } from 'node:fs/promises';

import type { ActivitiesRepository } from '../lib/storage/activities-repository.js';
import type { DailySummariesRepository } from '../lib/storage/daily-summaries-repository.js';
import type { SamplesRepository } from '../lib/storage/samples-repository.js';

export type DeleteTodayDataResult = {
  day: string;
  deletedSampleIds: string[];
  deletedActivityCount: number;
  deletedSummaryId: string | null;
  deletedScreenshotPaths: string[];
  deletedSummaryPath: string | null;
};

export type DeleteTodayDataFileRemover = (targetPath: string) => Promise<void>;

export interface ActivityWatchDeleteTodayDataAction {
  deleteTodayData(): Promise<DeleteTodayDataResult>;
}

type ActivityWatchDeleteTodayDataLogger = {
  log: (message: string) => void | Promise<void>;
};

export interface ActivityWatchDeleteTodayDataActionDependencies {
  samplesRepository: Pick<
    SamplesRepository,
    'deleteByIds' | 'listByCapturedAtRange'
  >;
  activitiesRepository: Pick<ActivitiesRepository, 'deleteBySampleIds'>;
  dailySummariesRepository: Pick<
    DailySummariesRepository,
    'deleteByDay' | 'getByDay'
  >;
  deleteFile?: DeleteTodayDataFileRemover;
  logger?: ActivityWatchDeleteTodayDataLogger;
  now?: () => Date;
}

export function createDeleteTodayDataAction(
  dependencies: ActivityWatchDeleteTodayDataActionDependencies,
): ActivityWatchDeleteTodayDataAction {
  const now = dependencies.now ?? (() => new Date());
  const deleteFile = dependencies.deleteFile ?? unlink;

  return {
    async deleteTodayData() {
      const currentTime = now();
      const day = formatLocalDay(currentTime);

      try {
        const [startInclusive, endExclusive] = getLocalDayRange(currentTime);
        const samples = dependencies.samplesRepository.listByCapturedAtRange(
          startInclusive,
          endExclusive,
        );
        const deletedSampleIds = samples.map((sample) => sample.id);
        const deletedScreenshotPaths = samples
          .flatMap((sample) => (sample.imagePath === null ? [] : [sample.imagePath]));
        const existingSummary = dependencies.dailySummariesRepository.getByDay(day);
        const deletedSummaryPath = existingSummary?.markdownPath ?? null;

        await deletePaths(deleteFile, deletedScreenshotPaths);
        await deleteOptionalPath(deleteFile, deletedSummaryPath);

        const deletedActivityCount =
          dependencies.activitiesRepository.deleteBySampleIds(deletedSampleIds);
        dependencies.samplesRepository.deleteByIds(deletedSampleIds);

        if (existingSummary !== null) {
          dependencies.dailySummariesRepository.deleteByDay(day);
        }

        const result: DeleteTodayDataResult = {
          day,
          deletedSampleIds,
          deletedActivityCount,
          deletedSummaryId: existingSummary?.id ?? null,
          deletedScreenshotPaths,
          deletedSummaryPath,
        };

        await logOutcome(
          dependencies.logger,
          `[delete-today-data] day=${day} samples=${deletedSampleIds.length} activities=${deletedActivityCount} summary=${result.deletedSummaryId ?? 'none'} screenshots=${deletedScreenshotPaths.length}`,
        );

        return result;
      } catch (error) {
        await logOutcome(
          dependencies.logger,
          `[delete-today-data] day=${day} failed: ${getErrorMessage(error)}`,
        );
        throw error;
      }
    },
  };
}

async function deletePaths(
  deleteFile: DeleteTodayDataFileRemover,
  targetPaths: string[],
): Promise<void> {
  for (const targetPath of targetPaths) {
    await deleteOptionalPath(deleteFile, targetPath);
  }
}

async function deleteOptionalPath(
  deleteFile: DeleteTodayDataFileRemover,
  targetPath: string | null,
): Promise<void> {
  if (targetPath === null) {
    return;
  }

  try {
    await deleteFile(targetPath);
  } catch (error) {
    if (isMissingFileError(error)) {
      return;
    }

    throw error;
  }
}

async function logOutcome(
  logger: ActivityWatchDeleteTodayDataLogger | undefined,
  message: string,
): Promise<void> {
  try {
    await logger?.log(message);
  } catch {}
}

function getLocalDayRange(date: Date): [string, string] {
  const startInclusive = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const endExclusive = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + 1,
  );

  return [startInclusive.toISOString(), endExclusive.toISOString()];
}

function formatLocalDay(date: Date): string {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

function isMissingFileError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}
