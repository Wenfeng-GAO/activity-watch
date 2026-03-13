import { describe, expect, it } from 'vitest';

import {
  createDefaultSettings,
  deserializeAppSettings,
  serializeAppSettings,
} from '../../../src/lib/domain/config';

describe('app settings serialization helpers', () => {
  it('serializes typed settings into string values for storage', () => {
    expect(
      serializeAppSettings({
        captureIntervalMinutes: 5,
        screenshotRetentionDays: 30,
        summaryGenerateTime: '08:45',
        excludedApps: ['Slack', 'Calendar'],
        modelProvider: 'openai-compatible',
        modelBaseUrl: 'https://openrouter.ai/api/v1/',
        visionModel: 'gpt-4.1',
        summaryModel: 'gpt-4.1-mini',
        launchAtLogin: true,
      }),
    ).toEqual({
      captureIntervalMinutes: '5',
      screenshotRetentionDays: '30',
      summaryGenerateTime: '08:45',
      excludedApps: '["Slack","Calendar"]',
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://openrouter.ai/api/v1/',
      visionModel: 'gpt-4.1',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: 'true',
    });
  });

  it('deserializes stored string values back into typed settings', () => {
    expect(
      deserializeAppSettings({
        captureIntervalMinutes: '15',
        screenshotRetentionDays: '14',
        summaryGenerateTime: '20:05',
        excludedApps: '["Linear","Slack"]',
        modelProvider: 'openai-compatible',
        modelBaseUrl: 'https://example.com/v1',
        visionModel: 'gpt-4.1-nano',
        summaryModel: 'gpt-4.1-mini',
        launchAtLogin: 'true',
      }),
    ).toEqual({
      captureIntervalMinutes: 15,
      screenshotRetentionDays: 14,
      summaryGenerateTime: '20:05',
      excludedApps: ['Linear', 'Slack'],
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://example.com/v1',
      visionModel: 'gpt-4.1-nano',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: true,
    });
  });

  it('uses defaults for missing stored values', () => {
    const defaults = createDefaultSettings();

    expect(
      deserializeAppSettings({
        summaryGenerateTime: '22:15',
      }),
    ).toEqual({
      ...defaults,
      summaryGenerateTime: '22:15',
    });
  });
});
