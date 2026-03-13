import { describe, expect, it } from 'vitest';

import { createDefaultSettings } from '../../../src/lib/domain/config';

describe('default settings', () => {
  it('uses the approved capture, retention, summary, and excluded-app defaults', () => {
    expect(createDefaultSettings()).toEqual({
      captureIntervalMinutes: 10,
      screenshotRetentionDays: 7,
      summaryGenerateTime: '21:30',
      excludedApps: [
        '1Password',
        'Messages',
        'Keychain Access',
        'System Settings',
      ],
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: false,
    });
  });
});
