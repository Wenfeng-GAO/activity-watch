import { describe, expect, it } from 'vitest';

import { createDefaultSettings } from '../../../src/lib/domain/config';

describe('default settings', () => {
  it('uses the approved capture, retention, and summary defaults', () => {
    expect(createDefaultSettings()).toEqual({
      captureIntervalMinutes: 10,
      screenshotRetentionDays: 7,
      summaryGenerateTime: '21:30',
      excludedApps: [],
      modelProvider: 'openai-compatible',
      launchAtLogin: false,
    });
  });
});
