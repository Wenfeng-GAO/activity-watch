import { describe, expect, it, vi } from 'vitest';

import {
  computeNextCaptureAt,
  createSchedulerLifecycleController,
} from '../../../src/main/scheduler';

describe('scheduler timing helper', () => {
  it('schedules the next capture from the provided timestamp and interval', () => {
    const now = new Date('2026-03-12T09:00:00.000Z');

    expect(computeNextCaptureAt(now, 10).toISOString()).toBe(
      '2026-03-12T09:10:00.000Z',
    );
  });
});

describe('scheduler lifecycle controller', () => {
  it('starts capture, analysis, and summary schedules and stops their explicit handles', async () => {
    const events: string[] = [];
    const captureStop = vi.fn(async () => {
      events.push('stop:capture');
    });
    const analysisStop = vi.fn(async () => {
      events.push('stop:analysis');
    });
    const summaryStop = vi.fn(async () => {
      events.push('stop:summary');
    });

    const controller = createSchedulerLifecycleController({
      startCaptureSchedule: vi.fn(async () => {
        events.push('start:capture');
        return { stop: captureStop };
      }),
      startAnalysisSchedule: vi.fn(async () => {
        events.push('start:analysis');
        return { stop: analysisStop };
      }),
      startSummarySchedule: vi.fn(async () => {
        events.push('start:summary');
        return { stop: summaryStop };
      }),
    });

    await controller.start();
    await controller.stop();

    expect(events).toEqual([
      'start:capture',
      'start:analysis',
      'start:summary',
      'stop:summary',
      'stop:analysis',
      'stop:capture',
    ]);
    expect(captureStop).toHaveBeenCalledTimes(1);
    expect(analysisStop).toHaveBeenCalledTimes(1);
    expect(summaryStop).toHaveBeenCalledTimes(1);
  });

  it('does not register duplicate schedules across repeated start and stop calls', async () => {
    const startCaptureSchedule = vi.fn(() => ({ stop: vi.fn() }));
    const startAnalysisSchedule = vi.fn(() => ({ stop: vi.fn() }));
    const startSummarySchedule = vi.fn(() => ({ stop: vi.fn() }));
    const controller = createSchedulerLifecycleController({
      startCaptureSchedule,
      startAnalysisSchedule,
      startSummarySchedule,
    });

    await controller.start();
    await controller.start();
    await controller.stop();
    await controller.stop();

    expect(startCaptureSchedule).toHaveBeenCalledTimes(1);
    expect(startAnalysisSchedule).toHaveBeenCalledTimes(1);
    expect(startSummarySchedule).toHaveBeenCalledTimes(1);
  });
});
