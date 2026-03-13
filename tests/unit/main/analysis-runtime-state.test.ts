import { describe, expect, it, vi } from 'vitest';

import {
  ACTIVITY_WATCH_ANALYSIS_BACKLOG_DEGRADED_THRESHOLD,
  ACTIVITY_WATCH_ANALYSIS_FAILURE_DEGRADED_THRESHOLD,
  createActivityWatchRuntimeStateController,
  resolveAnalysisRuntimeState,
  syncAnalysisRuntimeState,
} from '../../../src/main/index';
import type { SampleRecord } from '../../../src/lib/storage/samples-repository';

function createCapturedSampleRecord(
  id: string,
  overrides: Partial<SampleRecord> = {},
): SampleRecord {
  return {
    id,
    capturedAt: '2026-03-13T04:00:00.000Z',
    imagePath: `/tmp/screenshots/2026-03-13/${id}.png`,
    imageSha256: `${id}-sha`,
    frontmostApp: 'Code',
    windowTitle: 'analysis-runtime-state.ts',
    captureSource: 'scheduler',
    status: 'captured',
    skipReason: null,
    analysisStatus: 'pending',
    analysisAttempts: 0,
    analysisLastFailedAt: null,
    analysisNextRetryAt: null,
    errorMessage: null,
    createdAt: '2026-03-13T04:00:01.000Z',
    updatedAt: '2026-03-13T04:00:01.000Z',
    ...overrides,
  };
}

describe('resolveAnalysisRuntimeState', () => {
  it('moves running state to degraded when unresolved analysis backlog reaches the threshold', () => {
    expect(
      resolveAnalysisRuntimeState({
        currentState: { kind: 'running' },
        unresolvedAnalysisCount:
          ACTIVITY_WATCH_ANALYSIS_BACKLOG_DEGRADED_THRESHOLD,
        terminalFailureCount: 0,
      }),
    ).toEqual({
      kind: 'degraded',
      reason: 'analysis-backlog',
    });
  });

  it('prefers terminal analysis failures and preserves capture or summary failure degradation', () => {
    expect(
      resolveAnalysisRuntimeState({
        currentState: { kind: 'running' },
        unresolvedAnalysisCount:
          ACTIVITY_WATCH_ANALYSIS_BACKLOG_DEGRADED_THRESHOLD + 2,
        terminalFailureCount:
          ACTIVITY_WATCH_ANALYSIS_FAILURE_DEGRADED_THRESHOLD,
      }),
    ).toEqual({
      kind: 'degraded',
      reason: 'analysis-failures',
    });

    expect(
      resolveAnalysisRuntimeState({
        currentState: {
          kind: 'degraded',
          reason: 'capture-failures',
        },
        unresolvedAnalysisCount:
          ACTIVITY_WATCH_ANALYSIS_BACKLOG_DEGRADED_THRESHOLD + 2,
        terminalFailureCount:
          ACTIVITY_WATCH_ANALYSIS_FAILURE_DEGRADED_THRESHOLD,
      }),
    ).toEqual({
      kind: 'degraded',
      reason: 'capture-failures',
    });

    expect(
      resolveAnalysisRuntimeState({
        currentState: {
          kind: 'degraded',
          reason: 'summary-failures',
        },
        unresolvedAnalysisCount:
          ACTIVITY_WATCH_ANALYSIS_BACKLOG_DEGRADED_THRESHOLD + 2,
        terminalFailureCount:
          ACTIVITY_WATCH_ANALYSIS_FAILURE_DEGRADED_THRESHOLD,
      }),
    ).toEqual({
      kind: 'degraded',
      reason: 'summary-failures',
    });
  });
});

describe('syncAnalysisRuntimeState', () => {
  it('updates the runtime controller from repository health and recovers analysis degradation once cleared', () => {
    const listCapturedWithScreenshots = vi
      .fn()
      .mockReturnValueOnce(
        Array.from(
          { length: ACTIVITY_WATCH_ANALYSIS_BACKLOG_DEGRADED_THRESHOLD },
          (_, index) => createCapturedSampleRecord(`sample-backlog-${index + 1}`),
        ),
      )
      .mockReturnValueOnce([]);
    const runtimeState = createActivityWatchRuntimeStateController({
      kind: 'running',
    });

    expect(
      syncAnalysisRuntimeState({
        samplesRepository: {
          listCapturedWithScreenshots,
        },
        runtimeState,
        now: () => new Date('2026-03-13T04:10:00.000Z'),
      }),
    ).toMatchObject({
      unresolvedAnalysisCount:
        ACTIVITY_WATCH_ANALYSIS_BACKLOG_DEGRADED_THRESHOLD,
      terminalFailureCount: 0,
      runtimeState: {
        kind: 'degraded',
        reason: 'analysis-backlog',
      },
    });
    expect(runtimeState.getState()).toEqual({
      kind: 'degraded',
      reason: 'analysis-backlog',
    });

    expect(
      syncAnalysisRuntimeState({
        samplesRepository: {
          listCapturedWithScreenshots,
        },
        runtimeState,
        now: () => new Date('2026-03-13T04:15:00.000Z'),
      }),
    ).toMatchObject({
      unresolvedAnalysisCount: 0,
      terminalFailureCount: 0,
      runtimeState: {
        kind: 'running',
      },
    });
    expect(runtimeState.getState()).toEqual({
      kind: 'running',
    });
  });

  it('counts exhausted failed analyses toward the failure threshold', () => {
    const runtimeState = createActivityWatchRuntimeStateController({
      kind: 'running',
    });

    expect(
      syncAnalysisRuntimeState({
        samplesRepository: {
          listCapturedWithScreenshots: () =>
            Array.from(
              {
                length: ACTIVITY_WATCH_ANALYSIS_FAILURE_DEGRADED_THRESHOLD,
              },
              (_, index) =>
                createCapturedSampleRecord(`sample-failed-${index + 1}`, {
                  analysisStatus: 'failed',
                  analysisAttempts: 3,
                  analysisLastFailedAt: '2026-03-13T04:20:00.000Z',
                  analysisNextRetryAt: null,
                  errorMessage: 'provider unavailable',
                }),
            ),
        },
        runtimeState,
        now: () => new Date('2026-03-13T04:30:00.000Z'),
      }),
    ).toMatchObject({
      terminalFailureCount:
        ACTIVITY_WATCH_ANALYSIS_FAILURE_DEGRADED_THRESHOLD,
      runtimeState: {
        kind: 'degraded',
        reason: 'analysis-failures',
      },
    });
  });
});
