import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import type { AppSettings } from '../../../src/lib/domain/config.js';
import type {
  ActivityWatchModelConnectionTestResult,
  ActivityWatchSettingsSaveInput,
  ActivityWatchSettingsViewModel,
} from '../../../src/shared/settings.js';

import {
  createDefaultSettingsFormState,
  loadSettingsFormState,
  testSettingsConnection,
  persistSettingsFormState,
  saveSettingsFormState,
} from '../../../src/renderer/App';
import {
  SettingsPage,
  type SettingsSaveStatus,
  type SettingsFormState,
} from '../../../src/renderer/pages/SettingsPage';

describe('settings page', () => {
  it('seeds the settings form with the built-in excluded apps list', () => {
    expect(createDefaultSettingsFormState()).toMatchObject({
      excludedApps: '1Password\nMessages\nKeychain Access\nSystem Settings',
    });
  });

  it('renders editable settings fields and current values', () => {
    const formState = createSettingsFormState({
      captureIntervalMinutes: '15',
      screenshotRetentionDays: '30',
      summaryGenerateTime: '20:45',
      excludedApps: 'Slack\n1Password',
      launchAtLogin: true,
    });
    const html = renderToStaticMarkup(
      createElement(SettingsPage, {
        formState,
        saveStatus: createSettingsSaveStatus('success', 'Settings saved.'),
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
    expect(html).toContain('Settings saved.');
  });

  it('renders a missing API key state without exposing any secret value', () => {
    const html = renderToStaticMarkup(
      createElement(SettingsPage, {
        formState: createSettingsFormState({
          captureIntervalMinutes: '10',
          screenshotRetentionDays: '7',
          summaryGenerateTime: '21:30',
          modelBaseUrl: 'https://models.example.com/v1',
          summaryModel: 'o4-mini',
          hasModelApiKey: false,
        }),
      }),
    );

    expect(html).toContain('Model API Key');
    expect(html).toContain('No API key stored.');
    expect(html).not.toContain('Stored securely in Keychain.');
    expect(html).not.toContain('sk-live-');
  });

  it('renders visible saving feedback while a save is in progress', () => {
    const html = renderToStaticMarkup(
      createElement(SettingsPage, {
        formState: createSettingsFormState(),
        saveStatus: createSettingsSaveStatus('saving', 'Saving settings...'),
      }),
    );

    expect(html).toContain('Saving...');
    expect(html).toContain('Saving settings...');
    expect(html).toContain('role="status"');
    expect(html).toContain('disabled=""');
  });

  it('renders failure feedback as an alert when persistence fails', () => {
    const html = renderToStaticMarkup(
      createElement(SettingsPage, {
        formState: createSettingsFormState(),
        saveStatus: createSettingsSaveStatus(
          'failure',
          'Failed to save settings.',
        ),
      }),
    );

    expect(html).toContain('Save Settings');
    expect(html).toContain('Failed to save settings.');
    expect(html).toContain('role="alert"');
  });

  it('renders explicit model connection feedback and the test action', () => {
    const html = renderToStaticMarkup(
      createElement(SettingsPage, {
        formState: createSettingsFormState(),
        connectionStatus: {
          status: 'success',
          message: 'Connected to the provider.',
          details: 'You can use this configuration for AI features.',
        },
      }),
    );

    expect(html).toContain('Test Connection');
    expect(html).toContain('Connected to the provider.');
    expect(html).toContain('You can use this configuration for AI features.');
    expect(html).toContain('role="status"');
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

  it('maps a successful save result to success feedback and the persisted form state', async () => {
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
    const settingsApi = {
      load: vi.fn(),
      save: vi.fn(async () => ({
        settings: savedSettings,
        hasModelApiKey: true,
      })),
    };

    await expect(
      persistSettingsFormState(settingsApi, createSettingsFormState()),
    ).resolves.toEqual({
      formState: createSettingsFormState({
        captureIntervalMinutes: '20',
        screenshotRetentionDays: '60',
        summaryGenerateTime: '19:30',
        excludedApps: 'Calendar\nMail',
        modelBaseUrl: 'https://openrouter.ai/api/v1',
        visionModel: 'gpt-4.1',
        summaryModel: 'gpt-4.1-mini',
        launchAtLogin: false,
      }),
      saveStatus: createSettingsSaveStatus('success', 'Settings saved.'),
    });
  });

  it('maps a failed save result to failure feedback from the real persistence error', async () => {
    const settingsApi = {
      load: vi.fn(),
      save: vi.fn(async () => {
        throw new Error('persistence failed');
      }),
    };

    await expect(
      persistSettingsFormState(settingsApi, createSettingsFormState()),
    ).resolves.toEqual({
      saveStatus: createSettingsSaveStatus(
        'failure',
        'Failed to save settings.',
      ),
    });
  });

  it('maps a successful connection test result to renderer feedback through the preload settings api', async () => {
    const formState = createSettingsFormState({
      modelBaseUrl: 'https://openrouter.ai/api/v1',
      visionModel: 'gpt-4.1',
      summaryModel: 'gpt-4.1-mini',
    });
    const settingsApi = {
      load: vi.fn(),
      save: vi.fn(),
      testConnection: vi.fn(async () => ({
        status: 'connected',
        provider: 'openai-compatible',
        checkedModels: ['gpt-4.1', 'gpt-4.1-mini'],
        message: 'Connected to the provider.',
      } satisfies ActivityWatchModelConnectionTestResult)),
    };

    await expect(testSettingsConnection(settingsApi, formState)).resolves.toEqual({
      status: 'success',
      message: 'Connected to the provider.',
      details: 'You can use this configuration for AI features.',
    });
    expect(settingsApi.testConnection).toHaveBeenCalledWith({
      settings: {
        captureIntervalMinutes: 15,
        screenshotRetentionDays: 30,
        summaryGenerateTime: '20:45',
        excludedApps: ['Slack', '1Password'],
        modelProvider: 'openai-compatible',
        modelBaseUrl: 'https://openrouter.ai/api/v1',
        visionModel: 'gpt-4.1',
        summaryModel: 'gpt-4.1-mini',
        launchAtLogin: true,
      },
    });
  });
});

function createSettingsFormState(
  overrides: Partial<SettingsFormState> = {},
): SettingsFormState {
  return {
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
    ...overrides,
  };
}

function createSettingsSaveStatus(
  status: SettingsSaveStatus['status'],
  message: string,
): SettingsSaveStatus {
  return { status, message };
}
