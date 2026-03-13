import { describe, expect, it, vi } from 'vitest';

import {
  computeNextCaptureAt,
  createScheduledCaptureStarter,
  createSchedulerLifecycleController,
  runScheduledCaptureWork,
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

describe('scheduler runtime-state gate', () => {
  it('runs scheduled capture work when runtime state is running', async () => {
    const runCaptureWork = vi.fn(async () => {});

    await expect(
      runScheduledCaptureWork({
        runtimeState: {
          getState: () => ({ kind: 'running' }),
        },
        runCaptureWork,
      }),
    ).resolves.toEqual({
      status: 'executed',
      runtimeState: { kind: 'running' },
    });

    expect(runCaptureWork).toHaveBeenCalledTimes(1);
  });

  it('runs scheduled capture work when runtime state is degraded', async () => {
    const runCaptureWork = vi.fn(async () => {});

    await expect(
      runScheduledCaptureWork({
        runtimeState: {
          getState: () => ({ kind: 'degraded', reason: 'analysis-backlog' }),
        },
        runCaptureWork,
      }),
    ).resolves.toEqual({
      status: 'executed',
      runtimeState: { kind: 'degraded', reason: 'analysis-backlog' },
    });

    expect(runCaptureWork).toHaveBeenCalledTimes(1);
  });

  it.each([
    { kind: 'onboarding' } as const,
    {
      kind: 'needs_permission',
      missingPermissions: ['screen-recording'],
    } as const,
    {
      kind: 'needs_model_config',
      missingKeys: ['model_provider', 'model_api_key'],
    } as const,
    {
      kind: 'paused',
      resumeAt: new Date('2026-03-13T04:00:00.000Z'),
    } as const,
  ])(
    'skips scheduled capture work when runtime state is $kind',
    async (runtimeState) => {
      const runCaptureWork = vi.fn(async () => {});

      await expect(
        runScheduledCaptureWork({
          runtimeState: {
            getState: () => runtimeState,
          },
          runCaptureWork,
        }),
      ).resolves.toEqual({
        status: 'skipped',
        runtimeState,
      });

      expect(runCaptureWork).not.toHaveBeenCalled();
    },
  );
});

describe('scheduled capture starter', () => {
  it('starts capture cadence work and persists scheduler pipeline results', async () => {
    let scheduledTick: (() => void | Promise<void>) | undefined;
    const stop = vi.fn();
    const startInterval = vi.fn((callback: () => void | Promise<void>, intervalMs: number) => {
      scheduledTick = callback;
      expect(intervalMs).toBe(15 * 60_000);
      return { stop };
    });
    const pipelineResult = {
      status: 'captured' as const,
      id: 'capture-scheduled-1',
      capturedAt: '2026-03-13T08:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-13/capture-scheduled-1.png',
      imageSha256: 'sha-scheduled-1',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch',
      captureSource: 'scheduler' as const,
      createdAt: '2026-03-13T08:00:01.000Z',
      updatedAt: '2026-03-13T08:00:01.000Z',
    };
    const pipeline = {
      run: vi.fn(async () => pipelineResult),
    };
    const samplesRepository = {
      insertCapturedSample: vi.fn(),
      insertSkippedSample: vi.fn(),
    };

    const starter = createScheduledCaptureStarter({
      runtimeState: {
        getState: () => ({ kind: 'running' }),
      },
      pipeline,
      samplesRepository,
      getCaptureIntervalMinutes: () => 15,
      startInterval,
      now: () => new Date('2026-03-13T08:00:00.000Z'),
    });

    const handle = await starter();

    expect(startInterval).toHaveBeenCalledTimes(1);
    expect(scheduledTick).toBeTypeOf('function');

    await scheduledTick?.();

    expect(pipeline.run).toHaveBeenCalledWith({
      captureSource: 'scheduler',
      requestedAt: new Date('2026-03-13T08:00:00.000Z'),
    });
    expect(samplesRepository.insertCapturedSample).toHaveBeenCalledWith(
      pipelineResult,
    );
    expect(samplesRepository.insertSkippedSample).not.toHaveBeenCalled();

    await handle.stop();

    expect(stop).toHaveBeenCalledTimes(1);
  });
});
