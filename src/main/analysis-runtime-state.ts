import { type SampleRecord, type SamplesRepository } from '../lib/storage/samples-repository.js';
import { evaluateAnalysisRetryPolicy } from './analysis-retry-policy.js';
import type { ActivityWatchRuntimeStateController } from './runtime-state-controller.js';
import type { ActivityWatchRuntimeState } from './runtime-state.js';

export const ACTIVITY_WATCH_ANALYSIS_BACKLOG_DEGRADED_THRESHOLD = 3;
export const ACTIVITY_WATCH_ANALYSIS_FAILURE_DEGRADED_THRESHOLD = 3;

export interface ActivityWatchAnalysisHealthSnapshot {
  unresolvedAnalysisCount: number;
  terminalFailureCount: number;
}

export interface ResolveAnalysisRuntimeStateInput
  extends ActivityWatchAnalysisHealthSnapshot {
  currentState: ActivityWatchRuntimeState;
}

export interface SyncAnalysisRuntimeStateDependencies {
  samplesRepository: Pick<SamplesRepository, 'listCapturedWithScreenshots'>;
  runtimeState: Pick<ActivityWatchRuntimeStateController, 'getState' | 'setState'>;
  now?: () => Date;
}

export interface SyncAnalysisRuntimeStateResult
  extends ActivityWatchAnalysisHealthSnapshot {
  runtimeState: ActivityWatchRuntimeState;
}

export function resolveAnalysisRuntimeState(
  input: ResolveAnalysisRuntimeStateInput,
): ActivityWatchRuntimeState {
  if (
    input.currentState.kind !== 'running' &&
    input.currentState.kind !== 'degraded'
  ) {
    return input.currentState;
  }

  if (
    input.currentState.kind === 'degraded' &&
    (input.currentState.reason === 'capture-failures' ||
      input.currentState.reason === 'summary-failures')
  ) {
    return input.currentState;
  }

  if (
    input.terminalFailureCount >=
    ACTIVITY_WATCH_ANALYSIS_FAILURE_DEGRADED_THRESHOLD
  ) {
    return {
      kind: 'degraded',
      reason: 'analysis-failures',
    };
  }

  if (
    input.unresolvedAnalysisCount >=
    ACTIVITY_WATCH_ANALYSIS_BACKLOG_DEGRADED_THRESHOLD
  ) {
    return {
      kind: 'degraded',
      reason: 'analysis-backlog',
    };
  }

  return {
    kind: 'running',
  };
}

export function syncAnalysisRuntimeState(
  dependencies: SyncAnalysisRuntimeStateDependencies,
): SyncAnalysisRuntimeStateResult {
  const snapshot = createAnalysisHealthSnapshot(
    dependencies.samplesRepository.listCapturedWithScreenshots(),
    dependencies.now?.() ?? new Date(),
  );
  const currentState = dependencies.runtimeState.getState();
  const nextState = resolveAnalysisRuntimeState({
    currentState,
    ...snapshot,
  });

  if (!isSameRuntimeState(currentState, nextState)) {
    dependencies.runtimeState.setState(nextState);
  }

  return {
    ...snapshot,
    runtimeState: nextState,
  };
}

function createAnalysisHealthSnapshot(
  samples: SampleRecord[],
  now: Date,
): ActivityWatchAnalysisHealthSnapshot {
  return {
    unresolvedAnalysisCount: samples.filter(
      (sample) => sample.analysisStatus !== 'success',
    ).length,
    terminalFailureCount: samples.filter((sample) =>
      isTerminalAnalysisFailure(sample, now),
    ).length,
  };
}

function isTerminalAnalysisFailure(sample: SampleRecord, now: Date): boolean {
  if (sample.analysisStatus !== 'failed') {
    return false;
  }

  return !evaluateAnalysisRetryPolicy({
    attempts: sample.analysisAttempts,
    lastFailedAt: sample.analysisLastFailedAt ?? now,
    now,
  }).canRetry;
}

function isSameRuntimeState(
  left: ActivityWatchRuntimeState,
  right: ActivityWatchRuntimeState,
): boolean {
  if (left.kind !== right.kind) {
    return false;
  }

  switch (left.kind) {
    case 'onboarding':
    case 'running':
      return true;
    case 'needs_permission':
      return (
        right.kind === 'needs_permission' &&
        left.missingPermissions.length === right.missingPermissions.length &&
        left.missingPermissions.every(
          (permission, index) => permission === right.missingPermissions[index],
        )
      );
    case 'needs_model_config':
      return (
        right.kind === 'needs_model_config' &&
        left.missingKeys.length === right.missingKeys.length &&
        left.missingKeys.every((key, index) => key === right.missingKeys[index])
      );
    case 'paused':
      return (
        right.kind === 'paused' &&
        left.resumeAt.getTime() === right.resumeAt.getTime()
      );
    case 'degraded':
      return right.kind === 'degraded' && left.reason === right.reason;
  }
}
