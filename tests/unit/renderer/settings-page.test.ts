import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import type { AppSettings } from '../../../src/lib/domain/config.js';
import type {
  ActivityWatchSettingsSaveInput,
  ActivityWatchSettingsViewModel,
} from '../../../src/shared/settings.js';

import {
  loadSettingsFormState,
  saveSettingsFormState,
} from '../../../src/renderer/App';
import {
  SettingsPage,
  type SettingsFormState,
} from '../../../src/renderer/pages/SettingsPage';

describe('settings page', () => {
  it('renders editable settings fields and current values', () => {
    const formState: SettingsFormState = {
      captureIntervalMinutes: '15',
      screenshotRetentionDays: '30',
      summaryGenerateTime: '20:45',
      excludedApps: 'Slack\n1Password',
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'gpt-4.1-mini',
      hasModelApiKey: true,
      launchAtLogin: true,
    };
    const html = renderToStaticMarkup(
      createElement(SettingsPage, {
        formState,
        statusMessage: 'Saved settings.',
      }),
    );

    expect(html).toContain('Activity Watch Settings');
    expect(html).toContain('Capture Interval (minutes)');
    expect(html).toContain('Screenshot Retention (days)');
    expect(html).toContain('Daily Summary Time');
    expect(html).toContain('Excluded Apps');
    expect(html).toContain('Model Configuration');
    expect(html).toContain('Provider');
    expect(html).toContain('Base URL');
    expect(html).toContain('Vision Model');
    expect(html).toContain('Summary Model');
    expect(html).toContain('Model API Key');
    expect(html).toContain('Launch at Login');
    expect(html).toContain('15');
    expect(html).toContain('30');
    expect(html).toContain('20:45');
    expect(html).toContain('Slack');
    expect(html).toContain('1Password');
    expect(html).toContain('https://api.openai.com/v1');
    expect(html).toContain('gpt-4.1-mini');
    expect(html).toContain('OpenAI-Compatible');
    expect(html).toContain('Stored securely in Keychain.');
    expect(html).toContain('name="launchAtLogin"');
    expect(html).toContain('checked=""');
    expect(html).toContain('Save Settings');
    expect(html).toContain('Saved settings.');
  });

  it('renders a missing API key state without exposing any secret value', () => {
    const html = renderToStaticMarkup(
      createElement(SettingsPage, {
        formState: {
          captureIntervalMinutes: '10',
          screenshotRetentionDays: '7',
          summaryGenerateTime: '21:30',
          excludedApps: '',
          modelProvider: 'openai-compatible',
          modelBaseUrl: 'https://models.example.com/v1',
          visionModel: 'gpt-4.1-mini',
          summaryModel: 'o4-mini',
          hasModelApiKey: false,
          launchAtLogin: false,
        },
      }),
    );

    expect(html).toContain('Model API Key');
    expect(html).toContain('No API key stored.');
    expect(html).not.toContain('Stored securely in Keychain.');
    expect(html).not.toContain('sk-live-');
  });

  it('loads and saves settings through the preload settings API', async () => {
    const loadedSettings: AppSettings = {
      captureIntervalMinutes: 5,
      screenshotRetentionDays: 14,
      summaryGenerateTime: '22:15',
      excludedApps: ['Slack', '1Password'],
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: true,
    };
    const loadedSettingsViewModel: ActivityWatchSettingsViewModel = {
      settings: loadedSettings,
      hasModelApiKey: true,
    };
    const savedSettings: AppSettings = {
      captureIntervalMinutes: 20,
      screenshotRetentionDays: 60,
      summaryGenerateTime: '19:30',
      excludedApps: ['Calendar', 'Mail'],
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://openrouter.ai/api/v1',
      visionModel: 'gpt-4.1',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: false,
    };
    const savedSettingsViewModel: ActivityWatchSettingsViewModel = {
      settings: savedSettings,
      hasModelApiKey: true,
    };
    const settingsApi = {
      load: vi.fn(async () => loadedSettingsViewModel),
      save: vi.fn(async (input: ActivityWatchSettingsSaveInput) => ({
        settings: input.settings,
        hasModelApiKey: savedSettingsViewModel.hasModelApiKey,
      })),
    };

    await expect(loadSettingsFormState(settingsApi)).resolves.toEqual({
      captureIntervalMinutes: '5',
      screenshotRetentionDays: '14',
      summaryGenerateTime: '22:15',
      excludedApps: 'Slack\n1Password',
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'gpt-4.1-mini',
      hasModelApiKey: true,
      launchAtLogin: true,
    });

    await expect(
      saveSettingsFormState(settingsApi, {
        captureIntervalMinutes: '20',
        screenshotRetentionDays: '60',
        summaryGenerateTime: '19:30',
        excludedApps: 'Calendar\n\n Mail ',
        modelProvider: 'openai-compatible',
        modelBaseUrl: 'https://openrouter.ai/api/v1',
        visionModel: 'gpt-4.1',
        summaryModel: 'gpt-4.1-mini',
        hasModelApiKey: true,
        launchAtLogin: false,
      }),
    ).resolves.toEqual({
      captureIntervalMinutes: '20',
      screenshotRetentionDays: '60',
      summaryGenerateTime: '19:30',
      excludedApps: 'Calendar\nMail',
      modelProvider: 'openai-compatible',
      modelBaseUrl: 'https://openrouter.ai/api/v1',
      visionModel: 'gpt-4.1',
      summaryModel: 'gpt-4.1-mini',
      hasModelApiKey: true,
      launchAtLogin: false,
    });

    expect(settingsApi.load).toHaveBeenCalledTimes(1);
    expect(settingsApi.save).toHaveBeenCalledWith({
      settings: savedSettings,
    } satisfies ActivityWatchSettingsSaveInput);
  });
});
