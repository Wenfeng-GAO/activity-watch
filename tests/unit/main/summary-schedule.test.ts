import { describe, expect, it, vi } from 'vitest';

import {
  computeNextSummaryAt,
  createScheduledSummaryStarter,
} from '../../../src/main/index.js';

describe('summary schedule timing helper', () => {
  it('schedules the next summary later the same day when the configured time is still ahead', () => {
    const now = new Date(2026, 2, 13, 20, 0, 0, 0);

    expect(computeNextSummaryAt(now, '21:30').getTime()).toBe(
      new Date(2026, 2, 13, 21, 30, 0, 0).getTime(),
    );
  });

  it('rolls the next summary to the following day when the configured time has already passed', () => {
    const now = new Date(2026, 2, 13, 21, 45, 0, 0);

    expect(computeNextSummaryAt(now, '21:30').getTime()).toBe(
      new Date(2026, 2, 14, 21, 30, 0, 0).getTime(),
    );
  });
});

describe('scheduled summary starter', () => {
  it('triggers summary generation for the current local day and reschedules the next run', async () => {
    const timeouts: Array<{ callback: () => void | Promise<void>; delayMs: number }> =
      [];
    const timeoutStops: Array<ReturnType<typeof vi.fn>> = [];
    const startTimeout = vi.fn((callback: () => void | Promise<void>, delayMs: number) => {
      const stop = vi.fn();
      timeouts.push({ callback, delayMs });
      timeoutStops.push(stop);
      return { stop };
    });
    const writeDailySummary = vi.fn(async () => ({
      day: '2026-03-13',
      summaryId: 'summary-2026-03-13',
      markdownPath: '/tmp/summaries/2026-03-13.md',
      inputSampleCount: 4,
    }));
    const nowValues = [
      new Date(2026, 2, 13, 20, 0, 0, 0),
      new Date(2026, 2, 13, 21, 30, 0, 0),
      new Date(2026, 2, 13, 21, 30, 0, 0),
    ];
    const now = vi.fn(() => nowValues.shift() ?? new Date(2026, 2, 13, 21, 30, 0, 0));

    const starter = createScheduledSummaryStarter({
      getSummaryGenerateTime: () => '21:30',
      writeDailySummary,
      startTimeout,
      now,
    });

    const handle = await starter();

    expect(startTimeout).toHaveBeenCalledTimes(1);
    expect(timeouts[0]?.delayMs).toBe(90 * 60_000);

    await timeouts[0]?.callback();

    expect(writeDailySummary).toHaveBeenCalledWith({ day: '2026-03-13' });
    expect(startTimeout).toHaveBeenCalledTimes(2);
    expect(timeouts[1]?.delayMs).toBe(24 * 60 * 60_000);

    await handle.stop();

    expect(timeoutStops[1]).toHaveBeenCalledTimes(1);
  });

  it('reports summary generation failures and still schedules the next run', async () => {
    const timeouts: Array<{ callback: () => void | Promise<void>; delayMs: number }> =
      [];
    const startTimeout = vi.fn((callback: () => void | Promise<void>, delayMs: number) => {
      timeouts.push({ callback, delayMs });
      return { stop: vi.fn() };
    });
    const error = new Error('summary write failed');
    const writeDailySummary = vi.fn(async () => {
      throw error;
    });
    const onError = vi.fn(async () => {});
    const nowValues = [
      new Date(2026, 2, 13, 21, 0, 0, 0),
      new Date(2026, 2, 13, 21, 30, 0, 0),
      new Date(2026, 2, 13, 21, 30, 0, 0),
    ];
    const now = vi.fn(() => nowValues.shift() ?? new Date(2026, 2, 13, 21, 30, 0, 0));

    const starter = createScheduledSummaryStarter({
      getSummaryGenerateTime: () => '21:30',
      writeDailySummary,
      startTimeout,
      now,
      onError,
    });

    await starter();
    await timeouts[0]?.callback();

    expect(onError).toHaveBeenCalledWith(error);
    expect(startTimeout).toHaveBeenCalledTimes(2);
    expect(timeouts[1]?.delayMs).toBe(24 * 60 * 60_000);
  });
});
