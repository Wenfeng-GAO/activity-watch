import { describe, expect, it, vi } from 'vitest';

import {
  createActivityWatchRuntimeStateController,
  createRuntimeStateTrayRefreshParticipant,
  formatActivityWatchTrayStateLabel,
} from '../../../src/main/index.js';

describe('tray runtime state presentation', () => {
  it('formats runtime states into tray-friendly status labels', () => {
    expect(formatActivityWatchTrayStateLabel({ kind: 'onboarding' })).toBe(
      'Setup required',
    );
    expect(
      formatActivityWatchTrayStateLabel({
        kind: 'needs_permission',
        missingPermissions: ['screen-recording', 'accessibility'],
      }),
    ).toBe('Permissions needed: Screen Recording, Accessibility');
    expect(
      formatActivityWatchTrayStateLabel({
        kind: 'needs_model_config',
        missingKeys: ['model_provider', 'model_api_key'],
      }),
    ).toBe('Model config needed: Provider, API key');
    expect(formatActivityWatchTrayStateLabel({ kind: 'running' })).toBe(
      'Running',
    );
    expect(
      formatActivityWatchTrayStateLabel({
        kind: 'paused',
        resumeAt: new Date('2026-03-12T09:30:00.000Z'),
      }),
    ).toBe('Paused until 09:30 UTC');
    expect(
      formatActivityWatchTrayStateLabel({
        kind: 'degraded',
        reason: 'analysis-backlog',
      }),
    ).toBe('Degraded: Analysis backlog');
    expect(
      formatActivityWatchTrayStateLabel({
        kind: 'degraded',
        reason: 'analysis-failures',
      }),
    ).toBe('Degraded: Analysis failures');
    expect(
      formatActivityWatchTrayStateLabel({
        kind: 'degraded',
        reason: 'capture-failures',
      }),
    ).toBe('Degraded: Capture failures');
    expect(
      formatActivityWatchTrayStateLabel({
        kind: 'degraded',
        reason: 'summary-failures',
      }),
    ).toBe('Degraded: Summary failures');
  });

  it('refreshes the tray immediately and on later runtime-state changes with live snapshot data', () => {
    const runtimeState = createActivityWatchRuntimeStateController({
      kind: 'needs_permission',
      missingPermissions: ['screen-recording'],
    });
    const refreshTray = vi
      .fn()
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(true);
    const getSnapshot = vi
      .fn()
      .mockReturnValueOnce({
        nextCaptureLabel: 'Next capture at 09:10',
        todaySampleCount: 3,
        todayAnalyzedCount: 2,
      })
      .mockReturnValueOnce({
        nextCaptureLabel: 'Next capture at 09:20',
        todaySampleCount: 4,
        todayAnalyzedCount: 3,
      });

    const participant = createRuntimeStateTrayRefreshParticipant({
      runtimeState,
      refreshTray,
      getSnapshot,
    });

    participant.start();
    runtimeState.setState({ kind: 'running' });
    participant.stop();
    runtimeState.setState({
      kind: 'paused',
      resumeAt: new Date('2026-03-12T09:45:00.000Z'),
    });

    expect(refreshTray).toHaveBeenCalledTimes(2);
    expect(refreshTray).toHaveBeenNthCalledWith(1, {
      runtimeState: {
        kind: 'needs_permission',
        missingPermissions: ['screen-recording'],
      },
      nextCaptureLabel: 'Next capture at 09:10',
      todaySampleCount: 3,
      todayAnalyzedCount: 2,
    });
    expect(refreshTray).toHaveBeenNthCalledWith(2, {
      runtimeState: { kind: 'running' },
      nextCaptureLabel: 'Next capture at 09:20',
      todaySampleCount: 4,
      todayAnalyzedCount: 3,
    });
  });
});
