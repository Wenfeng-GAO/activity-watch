import { describe, expect, it } from 'vitest';

import { shouldSkipCapture } from '../../../src/main/capture';

describe('capture guard', () => {
  it('returns a paused skip result when the current time is before pause expiration', () => {
    const result = shouldSkipCapture({
      now: new Date('2026-03-12T09:00:00.000Z'),
      pauseUntil: new Date('2026-03-12T09:30:00.000Z'),
      frontmostApp: 'Finder',
      excludedApps: [],
    });

    expect(result).toEqual({ skip: true, reason: 'paused' });
  });

  it('returns an excluded-app skip result when the frontmost app is blocked', () => {
    const result = shouldSkipCapture({
      now: new Date('2026-03-12T09:00:00.000Z'),
      pauseUntil: null,
      frontmostApp: 'system settings',
      excludedApps: ['1Password', 'System Settings'],
    });

    expect(result).toEqual({ skip: true, reason: 'excluded-app' });
  });

  it('allows capture when the pause has expired and the app is not excluded', () => {
    const result = shouldSkipCapture({
      now: new Date('2026-03-12T09:30:00.000Z'),
      pauseUntil: new Date('2026-03-12T09:30:00.000Z'),
      frontmostApp: 'Finder',
      excludedApps: ['1Password'],
    });

    expect(result).toEqual({ skip: false });
  });
});
