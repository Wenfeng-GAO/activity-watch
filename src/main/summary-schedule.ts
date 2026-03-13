import { createDefaultSettings } from '../lib/domain/config.js';
import type { WriteDailySummaryInput } from './summary-writer.js';
import type { ActivityWatchSchedulerHandle, ActivityWatchSchedulerStarter } from './scheduler.js';

export type ActivityWatchScheduleTimeoutStarter = (
  callback: () => void | Promise<void>,
  delayMs: number,
) => ActivityWatchSchedulerHandle | Promise<ActivityWatchSchedulerHandle>;

export type ActivityWatchScheduledSummaryWriter = (
  input: WriteDailySummaryInput,
) => void | Promise<unknown>;

export interface ScheduledSummaryStarterDependencies {
  getSummaryGenerateTime: () => string;
  writeDailySummary: ActivityWatchScheduledSummaryWriter;
  startTimeout?: ActivityWatchScheduleTimeoutStarter;
  now?: () => Date;
  onError?: (error: unknown) => void | Promise<void>;
}

const DEFAULT_SUMMARY_GENERATE_TIME = createDefaultSettings().summaryGenerateTime;

export function computeNextSummaryAt(now: Date, summaryGenerateTime: string): Date {
  const { hours, minutes } = parseSummaryGenerateTime(summaryGenerateTime);
  const nextRunAt = new Date(now);

  nextRunAt.setHours(hours, minutes, 0, 0);

  if (nextRunAt.getTime() <= now.getTime()) {
    nextRunAt.setDate(nextRunAt.getDate() + 1);
  }

  return nextRunAt;
}

export function createScheduledSummaryStarter(
  dependencies: ScheduledSummaryStarterDependencies,
): ActivityWatchSchedulerStarter {
  const startTimeout = dependencies.startTimeout ?? startSchedulerTimeout;
  const now = dependencies.now ?? (() => new Date());

  return async () => {
    let stopped = false;
    let activeHandle: ActivityWatchSchedulerHandle | undefined;

    const scheduleNext = async () => {
      if (stopped) {
        return;
      }

      const scheduledFrom = now();
      const nextRunAt = computeNextSummaryAt(
        scheduledFrom,
        dependencies.getSummaryGenerateTime(),
      );
      const delayMs = Math.max(nextRunAt.getTime() - scheduledFrom.getTime(), 0);

      activeHandle = await startTimeout(async () => {
        if (stopped) {
          return;
        }

        try {
          await dependencies.writeDailySummary({
            day: formatLocalDay(now()),
          });
        } catch (error) {
          await dependencies.onError?.(error);
        } finally {
          await scheduleNext();
        }
      }, delayMs);
    };

    await scheduleNext();

    return {
      async stop() {
        stopped = true;
        await activeHandle?.stop();
      },
    };
  };
}

function parseSummaryGenerateTime(summaryGenerateTime: string): {
  hours: number;
  minutes: number;
} {
  const match = /^(?<hours>\d{1,2}):(?<minutes>\d{2})$/.exec(
    summaryGenerateTime.trim(),
  );

  if (!match?.groups) {
    return parseSummaryGenerateTime(DEFAULT_SUMMARY_GENERATE_TIME);
  }

  const hours = Number(match.groups.hours);
  const minutes = Number(match.groups.minutes);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return parseSummaryGenerateTime(DEFAULT_SUMMARY_GENERATE_TIME);
  }

  return { hours, minutes };
}

function formatLocalDay(date: Date): string {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function startSchedulerTimeout(
  callback: () => void | Promise<void>,
  delayMs: number,
): ActivityWatchSchedulerHandle {
  const timeout = setTimeout(() => {
    void callback();
  }, delayMs);

  return {
    stop: () => {
      clearTimeout(timeout);
    },
  };
}
