import { describe, expect, it } from 'vitest';

import { shouldDeleteScreenshot } from '../../../src/main/cleanup';

describe('cleanup policy', () => {
  it('marks screenshots older than the retention window for deletion', () => {
    const now = new Date('2026-03-12T12:00:00.000Z');
    const capturedAt = new Date('2026-03-05T11:59:59.000Z');

    expect(shouldDeleteScreenshot(capturedAt, now, 7)).toBe(true);
  });

  it('keeps screenshots that are still inside the retention window', () => {
    const now = new Date('2026-03-12T12:00:00.000Z');
    const capturedAt = new Date('2026-03-05T12:00:01.000Z');

    expect(shouldDeleteScreenshot(capturedAt, now, 7)).toBe(false);
  });
});
