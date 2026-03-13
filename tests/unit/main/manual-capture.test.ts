import { describe, expect, it, vi } from 'vitest';

import {
  createActivityWatchManualCaptureAction,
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
});
