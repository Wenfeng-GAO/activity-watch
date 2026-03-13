import { aggregateDailyActivities } from '../lib/summary/aggregate.js';
import {
  writeDailySummaryFile,
  type WriteDailySummaryFileInput,
} from '../lib/summary/file.js';
import { renderDailySummaryMarkdown } from '../lib/summary/markdown.js';
import type { ActivitiesRepository } from '../lib/storage/activities-repository.js';
import type { DailySummariesRepository } from '../lib/storage/daily-summaries-repository.js';
import type {
  ActivityWatchNotifications,
  CriticalFailureNotificationInput,
  SummarySuccessNotificationInput,
} from './notifications.js';
import type { ActivityWatchRuntimeStateController } from './runtime-state-controller.js';
import type { ActivityWatchRuntimeState } from './runtime-state.js';

export type SummaryFileWriter = (
  input: WriteDailySummaryFileInput,
) => Promise<string>;

export interface ActivityWatchSummaryWriterService {
  writeDailySummary(
    input: WriteDailySummaryInput,
  ): Promise<WriteDailySummaryResult>;
}

export interface ActivityWatchSummaryWriterServiceDependencies {
  activitiesRepository: Pick<ActivitiesRepository, 'listByDay'>;
  dailySummariesRepository: DailySummariesRepository;
  logger?: ActivityWatchSummaryWriterLogger;
  notifications?: Pick<
    ActivityWatchNotifications,
    'notifyCriticalFailure' | 'notifySummarySuccess'
  >;
  runtimeState?: Pick<
    ActivityWatchRuntimeStateController,
    'getState' | 'setState'
  >;
  summariesDir: string;
  writeSummaryFile?: SummaryFileWriter;
  now?: () => Date;
  createSummaryId?: (day: string) => string;
}

export interface WriteDailySummaryInput {
  day: string;
}

export interface WriteDailySummaryResult {
  day: string;
  summaryId: string;
  markdownPath: string;
  inputSampleCount: number;
}

type ActivityWatchSummaryWriterLogger = {
  log: (message: string) => void | Promise<void>;
};

export function createActivityWatchSummaryWriterService(
  dependencies: ActivityWatchSummaryWriterServiceDependencies,
): ActivityWatchSummaryWriterService {
  return {
    async writeDailySummary(input) {
      const writeSummaryFile =
        dependencies.writeSummaryFile ?? writeDailySummaryFile;
      const now = dependencies.now ?? (() => new Date());
      const createSummaryId =
        dependencies.createSummaryId ?? ((day: string) => `summary-${day}`);
      const existingSummary =
        dependencies.dailySummariesRepository.getByDay(input.day);
      const summaryId = existingSummary?.id ?? createSummaryId(input.day);
      let inputSampleCount = 0;

      if (existingSummary === null) {
        dependencies.dailySummariesRepository.create({
          id: summaryId,
          day: input.day,
          status: 'pending',
        });
      } else {
        dependencies.dailySummariesRepository.update(summaryId, {
          status: 'pending',
          markdownPath: null,
          generatedAt: null,
          inputSampleCount: 0,
          rawModel: null,
        });
      }

      try {
        const activities = dependencies.activitiesRepository.listByDay(input.day);
        inputSampleCount = activities.length;
        const aggregation = aggregateDailyActivities(activities);
        const markdown = renderDailySummaryMarkdown({
          day: input.day,
          aggregation,
        });
        const markdownPath = await writeSummaryFile({
          summariesDir: dependencies.summariesDir,
          day: input.day,
          markdown,
        });

        dependencies.dailySummariesRepository.update(summaryId, {
          status: 'success',
          markdownPath,
          generatedAt: now().toISOString(),
          inputSampleCount,
          rawModel: null,
        });
        restoreSummaryRuntimeState(dependencies.runtimeState);
        await notifySummarySuccess(dependencies.notifications, {
          day: input.day,
          inputSampleCount,
          markdownPath,
        });

        return {
          day: input.day,
          summaryId,
          markdownPath,
          inputSampleCount,
        };
      } catch (error) {
        dependencies.dailySummariesRepository.update(summaryId, {
          status: 'failed',
          markdownPath: null,
          generatedAt: null,
          inputSampleCount,
          rawModel: null,
        });
        markSummaryFailureRuntimeState(dependencies.runtimeState);
        await logSummaryFailure(dependencies.logger, input.day, error);
        await notifyCriticalFailure(dependencies.notifications, {
          title: 'Daily Summary Failed',
          context: `Summary generation failed for ${input.day}.`,
          error,
        });

        throw error;
      }
    },
  };
}

async function notifySummarySuccess(
  notifications:
    | Pick<ActivityWatchNotifications, 'notifySummarySuccess'>
    | undefined,
  input: SummarySuccessNotificationInput,
): Promise<void> {
  try {
    await notifications?.notifySummarySuccess(input);
  } catch {}
}

async function notifyCriticalFailure(
  notifications:
    | Pick<ActivityWatchNotifications, 'notifyCriticalFailure'>
    | undefined,
  input: CriticalFailureNotificationInput,
): Promise<void> {
  try {
    await notifications?.notifyCriticalFailure(input);
  } catch {}
}

async function logSummaryFailure(
  logger: ActivityWatchSummaryWriterLogger | undefined,
  day: string,
  error: unknown,
): Promise<void> {
  try {
    await logger?.log(
      `[summary-writer] Summary generation failed for ${day}: ${getErrorMessage(
        error,
      )}`,
    );
  } catch {}
}

function restoreSummaryRuntimeState(
  runtimeState:
    | Pick<ActivityWatchRuntimeStateController, 'getState' | 'setState'>
    | undefined,
): void {
  if (shouldRestoreRunningState(runtimeState?.getState())) {
    runtimeState?.setState({ kind: 'running' });
  }
}

function markSummaryFailureRuntimeState(
  runtimeState:
    | Pick<ActivityWatchRuntimeStateController, 'getState' | 'setState'>
    | undefined,
): void {
  if (shouldMarkSummaryFailure(runtimeState?.getState())) {
    runtimeState?.setState({
      kind: 'degraded',
      reason: 'summary-failures',
    });
  }
}

function shouldRestoreRunningState(
  runtimeState: ActivityWatchRuntimeState | undefined,
): boolean {
  return (
    runtimeState?.kind === 'degraded' &&
    runtimeState.reason === 'summary-failures'
  );
}

function shouldMarkSummaryFailure(
  runtimeState: ActivityWatchRuntimeState | undefined,
): boolean {
  return runtimeState === undefined || runtimeState.kind === 'running';
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}
