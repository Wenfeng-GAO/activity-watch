export type ActivityWatchSchedulerHandle = {
  stop: () => void | Promise<void>;
};

export type ActivityWatchSchedulerStarter = () =>
  | ActivityWatchSchedulerHandle
  | Promise<ActivityWatchSchedulerHandle>;

export interface SchedulerLifecycleControllerDependencies {
  startCaptureSchedule: ActivityWatchSchedulerStarter;
  startAnalysisSchedule: ActivityWatchSchedulerStarter;
  startSummarySchedule: ActivityWatchSchedulerStarter;
}

export interface ActivityWatchSchedulerLifecycleController {
  start: () => Promise<void>;
  stop: () => Promise<void>;
}

export function computeNextCaptureAt(
  now: Date,
  intervalMinutes: number,
): Date {
  return new Date(now.getTime() + intervalMinutes * 60_000);
}

export function createSchedulerLifecycleController(
  dependencies: SchedulerLifecycleControllerDependencies,
): ActivityWatchSchedulerLifecycleController {
  let activeHandles: ActivityWatchSchedulerHandle[] | undefined;

  return {
    async start() {
      if (activeHandles) {
        return;
      }

      const captureHandle = await dependencies.startCaptureSchedule();
      const analysisHandle = await dependencies.startAnalysisSchedule();
      const summaryHandle = await dependencies.startSummarySchedule();

      activeHandles = [captureHandle, analysisHandle, summaryHandle];
    },
    async stop() {
      if (!activeHandles) {
        return;
      }

      for (const handle of [...activeHandles].reverse()) {
        await handle.stop();
      }

      activeHandles = undefined;
    },
  };
}
