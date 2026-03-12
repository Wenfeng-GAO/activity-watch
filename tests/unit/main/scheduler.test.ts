import { describe, expect, it } from 'vitest';

import { computeNextCaptureAt } from '../../../src/main/scheduler';

describe('scheduler timing helper', () => {
  it('schedules the next capture from the provided timestamp and interval', () => {
    const now = new Date('2026-03-12T09:00:00.000Z');

    expect(computeNextCaptureAt(now, 10).toISOString()).toBe(
      '2026-03-12T09:10:00.000Z',
    );
  });
});
