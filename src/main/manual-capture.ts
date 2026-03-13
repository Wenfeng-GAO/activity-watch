import type { SamplesRepository } from '../lib/storage/samples-repository.js';
import {
  ActivityWatchCapturePipelineError,
  persistCaptureResult,
  runManualCapturePipeline,
  type ActivityWatchCapturePipeline,
  type ActivityWatchCapturePipelineResult,
} from './capture.js';
import type { ActivityWatchNotifications } from './notifications.js';
import type { ActivityWatchRuntimeStateController } from './runtime-state-controller.js';

export interface ActivityWatchManualCaptureAction {
  captureNow(): Promise<ActivityWatchCapturePipelineResult>;
}

type ActivityWatchManualCaptureLogger = {
  log: (message: string) => void | Promise<void>;
};

export interface ActivityWatchManualCaptureActionDependencies {
  pipeline: Pick<ActivityWatchCapturePipeline, 'run'>;
  samplesRepository: SamplesRepository;
  refreshVisibleState?: () => void | Promise<void>;
  notifications?: Pick<
    ActivityWatchNotifications,
    'notifyCriticalFailure' | 'notifyManualCaptureResult'
  >;
  runtimeState?: Pick<ActivityWatchRuntimeStateController, 'setState'>;
  logger?: ActivityWatchManualCaptureLogger;
  now?: () => Date;
}

export function createActivityWatchManualCaptureAction(
  dependencies: ActivityWatchManualCaptureActionDependencies,
): ActivityWatchManualCaptureAction {
  return {
    async captureNow() {
      try {
        const result = await runManualCapturePipeline({
          pipeline: dependencies.pipeline,
          now: dependencies.now,
        });

        persistCaptureResult(dependencies.samplesRepository, result);
        await notifyManualCaptureResult(dependencies.notifications, {
          status: result.status,
          capturedAt: result.capturedAt,
        });
        await dependencies.refreshVisibleState?.();

        return result;
      } catch (error) {
        dependencies.runtimeState?.setState({
          kind: 'degraded',
          reason: 'capture-failures',
        });
        await logCaptureFailure(dependencies.logger, error);
        await notifyCriticalFailure(dependencies.notifications, error);

        throw error;
      }
    },
  };
}

async function notifyManualCaptureResult(
  notifications:
    | Pick<ActivityWatchNotifications, 'notifyManualCaptureResult'>
    | undefined,
  input: {
    status: 'captured' | 'skipped';
    capturedAt: string;
  },
): Promise<void> {
  try {
    await notifications?.notifyManualCaptureResult(input);
  } catch {}
}

async function notifyCriticalFailure(
  notifications:
    | Pick<ActivityWatchNotifications, 'notifyCriticalFailure'>
    | undefined,
  error: unknown,
): Promise<void> {
  try {
    await notifications?.notifyCriticalFailure({
      title: 'Manual Capture Failed',
      context: `Manual capture failed at ${getCaptureFailureTimestamp(error)}.`,
      error: getCaptureFailureCause(error),
    });
  } catch {}
}

async function logCaptureFailure(
  logger: ActivityWatchManualCaptureLogger | undefined,
  error: unknown,
): Promise<void> {
  try {
    await logger?.log(
      `[manual-capture] ${getCaptureFailureMessage(error)}: ${getErrorMessage(
        getCaptureFailureCause(error),
      )}`,
    );
  } catch {}
}

function getCaptureFailureTimestamp(error: unknown): string {
  if (error instanceof ActivityWatchCapturePipelineError) {
    return error.input.requestedAt.toISOString();
  }

  return new Date(0).toISOString();
}

function getCaptureFailureMessage(error: unknown): string {
  if (error instanceof ActivityWatchCapturePipelineError) {
    return error.message;
  }

  return 'Manual capture failed';
}

function getCaptureFailureCause(error: unknown): unknown {
  if (error instanceof ActivityWatchCapturePipelineError) {
    return error.cause;
  }

  return error;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}
