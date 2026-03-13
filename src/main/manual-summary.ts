import type { ActivityWatchRuntimeStateController } from './runtime-state-controller.js';
import type {
  ActivityWatchRuntimeDegradedReason,
  ActivityWatchRuntimeState,
} from './runtime-state.js';
import type {
  ActivityWatchSummaryWriterService,
  WriteDailySummaryResult,
} from './summary-writer.js';

export interface ActivityWatchManualSummaryAction {
  generateSummaryNow(): Promise<WriteDailySummaryResult>;
}

export interface ActivityWatchManualSummaryActionDependencies {
  summaryWriter: Pick<ActivityWatchSummaryWriterService, 'writeDailySummary'>;
  runtimeState?: Pick<
    ActivityWatchRuntimeStateController,
    'getState' | 'setState'
  >;
  now?: () => Date;
}

const SUMMARY_FAILURE_REASON: ActivityWatchRuntimeDegradedReason =
  'summary-failures';

export function createActivityWatchManualSummaryAction(
  dependencies: ActivityWatchManualSummaryActionDependencies,
): ActivityWatchManualSummaryAction {
  const now = dependencies.now ?? (() => new Date());

  return {
    async generateSummaryNow() {
      try {
        const result = await dependencies.summaryWriter.writeDailySummary({
          day: formatLocalSummaryDay(now()),
        });

        if (shouldRestoreRunningState(dependencies.runtimeState?.getState())) {
          dependencies.runtimeState?.setState({ kind: 'running' });
        }

        return result;
      } catch (error) {
        if (shouldMarkSummaryFailure(dependencies.runtimeState?.getState())) {
          dependencies.runtimeState?.setState({
            kind: 'degraded',
            reason: SUMMARY_FAILURE_REASON,
          });
        }

        throw error;
      }
    },
  };
}

function shouldRestoreRunningState(
  runtimeState: ActivityWatchRuntimeState | undefined,
): boolean {
  return (
    runtimeState?.kind === 'degraded' &&
    runtimeState.reason === SUMMARY_FAILURE_REASON
  );
}

function shouldMarkSummaryFailure(
  runtimeState: ActivityWatchRuntimeState | undefined,
): boolean {
  return runtimeState === undefined || runtimeState.kind === 'running';
}

function formatLocalSummaryDay(date: Date): string {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}
