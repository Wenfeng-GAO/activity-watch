import { describe, expect, it, vi } from 'vitest';

import {
  createActivityWatchManualCaptureAction,
  createActivityWatchRuntimeStateController,
} from '../../../src/main/index.js';
import type { TrayActionItem } from '../../../src/main/tray.js';
import { createTrayMenuModel } from '../../../src/main/tray.js';

describe('manual capture action', () => {
  it('lets the tray Capture Now action run the shared manual pipeline, persist the sample, and refresh visible state', async () => {
    const pipelineResult = {
      status: 'captured' as const,
      id: 'manual-capture-1',
      capturedAt: '2026-03-13T07:30:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-13/manual-capture-1.png',
      imageSha256: 'sha-manual-1',
      frontmostApp: 'Visual Studio Code',
      windowTitle: 'activity-watch',
      captureSource: 'manual' as const,
      createdAt: '2026-03-13T07:30:01.000Z',
      updatedAt: '2026-03-13T07:30:01.000Z',
    };
    const pipeline = {
      run: vi.fn(async () => pipelineResult),
    };
    const samplesRepository = {
      getById: vi.fn(),
      listPendingCaptured: vi.fn(),
      listCapturedWithScreenshots: vi.fn(),
      insertCapturedSample: vi.fn(),
      insertSkippedSample: vi.fn(),
      update: vi.fn(),
    };
    const refreshVisibleState = vi.fn(async () => {});
    const manualCapture = createActivityWatchManualCaptureAction({
      pipeline,
      samplesRepository,
      refreshVisibleState,
      now: () => new Date('2026-03-13T07:30:00.000Z'),
    });
    const trayMenu = createTrayMenuModel({
      stateLabel: 'Running',
      nextCaptureLabel: 'Next capture at 07:35',
      todaySampleCount: 2,
      todayAnalyzedCount: 1,
      handlers: {
        captureNow: () => manualCapture.captureNow(),
      },
    });

    const captureNowItem = trayMenu.find(
      (item): item is TrayActionItem => item.id === 'action.captureNow',
    );

    if (!captureNowItem) {
      throw new Error('expected Capture Now tray action');
    }

    await expect(captureNowItem.onSelect()).resolves.toEqual(pipelineResult);

    expect(pipeline.run).toHaveBeenCalledWith({
      captureSource: 'manual',
      requestedAt: new Date('2026-03-13T07:30:00.000Z'),
    });
    expect(samplesRepository.insertCapturedSample).toHaveBeenCalledWith(
      pipelineResult,
    );
    expect(samplesRepository.insertSkippedSample).not.toHaveBeenCalled();
    expect(refreshVisibleState).toHaveBeenCalledTimes(1);
  });

  it('surfaces a completion notification after a successful manual capture', async () => {
    const pipelineResult = {
      status: 'captured' as const,
      id: 'manual-capture-2',
      capturedAt: '2026-03-13T08:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-13/manual-capture-2.png',
      imageSha256: 'sha-manual-2',
      frontmostApp: 'Terminal',
      windowTitle: 'activity-watch',
      captureSource: 'manual' as const,
      createdAt: '2026-03-13T08:00:01.000Z',
      updatedAt: '2026-03-13T08:00:01.000Z',
    };
    const notifications = {
      notifyManualCaptureResult: vi.fn(),
      notifyCriticalFailure: vi.fn(),
    };
    const manualCapture = createActivityWatchManualCaptureAction({
      pipeline: {
        run: vi.fn(async () => pipelineResult),
      },
      samplesRepository: {
        getById: vi.fn(),
        listPendingCaptured: vi.fn(),
        listCapturedWithScreenshots: vi.fn(),
        insertCapturedSample: vi.fn(),
        insertSkippedSample: vi.fn(),
        update: vi.fn(),
      },
      notifications,
      now: () => new Date('2026-03-13T08:00:00.000Z'),
    });

    await expect(manualCapture.captureNow()).resolves.toEqual(pipelineResult);

    expect(notifications.notifyManualCaptureResult).toHaveBeenCalledWith({
      status: 'captured',
      capturedAt: '2026-03-13T08:00:00.000Z',
    });
    expect(notifications.notifyCriticalFailure).not.toHaveBeenCalled();
  });

  it('logs and exposes manual capture failures through runtime state and a critical notification', async () => {
    const pipelineError = new Error('screen capture permission denied');
    const logger = {
      log: vi.fn(async () => {}),
    };
    const runtimeState = createActivityWatchRuntimeStateController({
      kind: 'running',
    });
    const notifications = {
      notifyManualCaptureResult: vi.fn(),
      notifyCriticalFailure: vi.fn(),
    };
    const manualCapture = createActivityWatchManualCaptureAction({
      pipeline: {
        run: vi.fn(async () => {
          throw pipelineError;
        }),
      },
      samplesRepository: {
        getById: vi.fn(),
        listPendingCaptured: vi.fn(),
        listCapturedWithScreenshots: vi.fn(),
        insertCapturedSample: vi.fn(),
        insertSkippedSample: vi.fn(),
        update: vi.fn(),
      },
      logger,
      notifications,
      runtimeState,
      now: () => new Date('2026-03-13T08:15:00.000Z'),
    });

    await expect(manualCapture.captureNow()).rejects.toThrow(
      'Capture pipeline failed for manual capture at 2026-03-13T08:15:00.000Z',
    );

    expect(logger.log).toHaveBeenCalledWith(
      '[manual-capture] Capture pipeline failed for manual capture at 2026-03-13T08:15:00.000Z: screen capture permission denied',
    );
    expect(runtimeState.getState()).toEqual({
      kind: 'degraded',
      reason: 'capture-failures',
    });
    expect(notifications.notifyManualCaptureResult).not.toHaveBeenCalled();
    expect(notifications.notifyCriticalFailure).toHaveBeenCalledWith({
      title: 'Manual Capture Failed',
      context: 'Manual capture failed at 2026-03-13T08:15:00.000Z.',
      error: pipelineError,
    });
  });
});
