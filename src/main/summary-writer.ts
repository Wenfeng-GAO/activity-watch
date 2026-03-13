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
  notifications?: Pick<
    ActivityWatchNotifications,
    'notifyCriticalFailure' | 'notifySummarySuccess'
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
