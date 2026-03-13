import { describe, expect, it } from 'vitest';

import { isExcludedApp } from '../../../src/main/excluded-app-matcher';

describe('excluded app matcher', () => {
  it('matches frontmost app names case-insensitively', () => {
    expect(
      isExcludedApp({
        frontmostApp: 'system settings',
        excludedApps: ['1Password', 'System Settings'],
      }),
    ).toBe(true);
  });

  it('returns false when no excluded app matches the frontmost app', () => {
    expect(
      isExcludedApp({
        frontmostApp: 'Finder',
        excludedApps: ['1Password', 'System Settings'],
      }),
    ).toBe(false);
  });
});
