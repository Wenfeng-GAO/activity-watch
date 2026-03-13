import { describe, expect, it } from 'vitest';

import * as main from '../../../src/main/index';

type AnalysisRetryPolicyEvaluator = (input: {
  attempts: number;
  lastFailedAt: string;
  now: string;
}) => {
  canRetry: boolean;
  isEligibleNow: boolean;
  nextEligibleAt: string | null;
  remainingAttempts: number;
  retryDelayMs: number | null;
};

function requireEvaluateAnalysisRetryPolicy(): AnalysisRetryPolicyEvaluator {
  expect(main).toHaveProperty('evaluateAnalysisRetryPolicy');

  const evaluate = (
    main as {
      evaluateAnalysisRetryPolicy?: AnalysisRetryPolicyEvaluator;
    }
  ).evaluateAnalysisRetryPolicy;

  expect(evaluate).toBeTypeOf('function');

  return evaluate as AnalysisRetryPolicyEvaluator;
}

describe('evaluateAnalysisRetryPolicy', () => {
  it('delays the first retry attempt by one minute', () => {
    const evaluateAnalysisRetryPolicy = requireEvaluateAnalysisRetryPolicy();

    expect(
      evaluateAnalysisRetryPolicy({
        attempts: 1,
        lastFailedAt: '2026-03-13T09:00:00.000Z',
        now: '2026-03-13T09:00:30.000Z',
      }),
    ).toEqual({
      canRetry: true,
      isEligibleNow: false,
      nextEligibleAt: '2026-03-13T09:01:00.000Z',
      remainingAttempts: 2,
      retryDelayMs: 60_000,
    });
  });

  it('makes the second retry eligible after a longer backoff window', () => {
    const evaluateAnalysisRetryPolicy = requireEvaluateAnalysisRetryPolicy();

    expect(
      evaluateAnalysisRetryPolicy({
        attempts: 2,
        lastFailedAt: '2026-03-13T09:00:00.000Z',
        now: '2026-03-13T09:05:00.000Z',
      }),
    ).toEqual({
      canRetry: true,
      isEligibleNow: true,
      nextEligibleAt: '2026-03-13T09:05:00.000Z',
      remainingAttempts: 1,
      retryDelayMs: 300_000,
    });
  });

  it('marks retries as exhausted once the maximum attempt count is reached', () => {
    const evaluateAnalysisRetryPolicy = requireEvaluateAnalysisRetryPolicy();

    expect(
      evaluateAnalysisRetryPolicy({
        attempts: 3,
        lastFailedAt: '2026-03-13T09:00:00.000Z',
        now: '2026-03-13T09:30:00.000Z',
      }),
    ).toEqual({
      canRetry: false,
      isEligibleNow: false,
      nextEligibleAt: null,
      remainingAttempts: 0,
      retryDelayMs: null,
    });
  });
});
