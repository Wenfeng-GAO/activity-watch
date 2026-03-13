export const ACTIVITY_WATCH_ANALYSIS_MAX_RETRY_ATTEMPTS = 3;
export const ACTIVITY_WATCH_ANALYSIS_RETRY_BACKOFF_MS = [
  0,
  60_000,
  300_000,
] as const;

export interface EvaluateAnalysisRetryPolicyInput {
  attempts: number;
  lastFailedAt: Date | string;
  now?: Date | string;
}

export interface ActivityWatchAnalysisRetryPolicyResult {
  canRetry: boolean;
  isEligibleNow: boolean;
  nextEligibleAt: string | null;
  remainingAttempts: number;
  retryDelayMs: number | null;
}

export function evaluateAnalysisRetryPolicy(
  input: EvaluateAnalysisRetryPolicyInput,
): ActivityWatchAnalysisRetryPolicyResult {
  const attempts = normalizeAttempts(input.attempts);
  const remainingAttempts = Math.max(
    0,
    ACTIVITY_WATCH_ANALYSIS_MAX_RETRY_ATTEMPTS - attempts,
  );

  if (remainingAttempts === 0) {
    return {
      canRetry: false,
      isEligibleNow: false,
      nextEligibleAt: null,
      remainingAttempts,
      retryDelayMs: null,
    };
  }

  const retryDelayMs = getRetryDelayMs(attempts);
  const lastFailedAtMs = toTimestamp(input.lastFailedAt);
  const nextEligibleAtMs = lastFailedAtMs + retryDelayMs;
  const nowMs = toTimestamp(input.now ?? new Date());

  return {
    canRetry: true,
    isEligibleNow: nowMs >= nextEligibleAtMs,
    nextEligibleAt: new Date(nextEligibleAtMs).toISOString(),
    remainingAttempts,
    retryDelayMs,
  };
}

function normalizeAttempts(attempts: number): number {
  if (!Number.isFinite(attempts)) {
    return 0;
  }

  return Math.max(0, Math.trunc(attempts));
}

function getRetryDelayMs(attempts: number): number {
  return (
    ACTIVITY_WATCH_ANALYSIS_RETRY_BACKOFF_MS[
      Math.min(
        attempts,
        ACTIVITY_WATCH_ANALYSIS_RETRY_BACKOFF_MS.length - 1,
      )
    ] ?? 0
  );
}

function toTimestamp(value: Date | string): number {
  if (value instanceof Date) {
    return value.getTime();
  }

  return new Date(value).getTime();
}
