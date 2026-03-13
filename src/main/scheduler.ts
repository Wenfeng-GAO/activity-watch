import type { ActivityWatchRuntimeStateController } from './runtime-state-controller.js';
import type { ActivityWatchRuntimeState } from './runtime-state.js';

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

export type ActivityWatchScheduledCaptureWork = () => void | Promise<void>;

export type ActivityWatchScheduledCaptureResult =
  | {
      status: 'executed';
      runtimeState: ActivityWatchRuntimeState;
    }
  | {
      status: 'skipped';
      runtimeState: ActivityWatchRuntimeState;
    };

export interface RunScheduledCaptureWorkDependencies {
  runtimeState: Pick<ActivityWatchRuntimeStateController, 'getState'>;
  runCaptureWork: ActivityWatchScheduledCaptureWork;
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

export async function runScheduledCaptureWork(
  dependencies: RunScheduledCaptureWorkDependencies,
): Promise<ActivityWatchScheduledCaptureResult> {
  const runtimeState = dependencies.runtimeState.getState();

  if (!allowsScheduledCapture(runtimeState)) {
    return {
      status: 'skipped',
      runtimeState,
    };
  }

  await dependencies.runCaptureWork();

  return {
    status: 'executed',
    runtimeState,
  };
}

function allowsScheduledCapture(runtimeState: ActivityWatchRuntimeState): boolean {
  switch (runtimeState.kind) {
    case 'running':
    case 'degraded':
      return true;
    case 'onboarding':
    case 'needs_permission':
    case 'needs_model_config':
    case 'paused':
      return false;
  }
}
