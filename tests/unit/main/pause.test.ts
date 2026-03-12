import { describe, expect, it } from 'vitest';

import {
  pauseForOneHour,
  pauseForThirtyMinutes,
  pauseUntilEndOfDay,
} from '../../../src/main/pause';

describe('pause state helpers', () => {
  it('computes a pause expiration 30 minutes after the provided time', () => {
    const now = new Date('2026-03-12T09:00:00.000Z');

    expect(pauseForThirtyMinutes(now).toISOString()).toBe(
      '2026-03-12T09:30:00.000Z',
    );
  });

  it('computes a pause expiration 1 hour after the provided time', () => {
    const now = new Date('2026-03-12T09:00:00.000Z');

    expect(pauseForOneHour(now).toISOString()).toBe(
      '2026-03-12T10:00:00.000Z',
    );
  });

  it('computes the pause expiration at the end of the current local day', () => {
    const now = new Date('2026-03-12T09:15:27.500');

    const expiresAt = pauseUntilEndOfDay(now);

    expect(expiresAt).not.toBe(now);
    expect(expiresAt.getFullYear()).toBe(now.getFullYear());
    expect(expiresAt.getMonth()).toBe(now.getMonth());
    expect(expiresAt.getDate()).toBe(now.getDate());
    expect(expiresAt.getHours()).toBe(23);
    expect(expiresAt.getMinutes()).toBe(59);
    expect(expiresAt.getSeconds()).toBe(59);
    expect(expiresAt.getMilliseconds()).toBe(999);
    expect(expiresAt.getTime()).toBeGreaterThan(now.getTime());
  });
});
