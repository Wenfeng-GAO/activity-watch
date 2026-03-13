import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { afterEach, describe, expect, it } from 'vitest';

import {
  loadSettingsFormState,
  persistSettingsFormState,
  resolveRendererSurfaceFromHash,
} from '../../src/renderer/App.js';
import {
  SettingsPage,
  type SettingsFormState,
} from '../../src/renderer/pages/SettingsPage.js';
import {
  createSettingsTrayE2eHarness,
  type ActivityWatchSettingsTrayE2eHarness,
} from './helpers/settings-tray-harness.js';

describe('settings and tray workflow integration', () => {
  const harnesses: ActivityWatchSettingsTrayE2eHarness[] = [];
  const originalTimeZone = process.env.TZ;

  afterEach(async () => {
    process.env.TZ = originalTimeZone;
    await Promise.all(harnesses.splice(0).map((harness) => harness.cleanup()));
  });

  it('covers opening settings, saving changes, and invoking tray capture and summary actions', async () => {
    process.env.TZ = 'Asia/Shanghai';

    const harness = await createSettingsTrayE2eHarness({
      fixture: {
        settings: {
          captureIntervalMinutes: 5,
          screenshotRetentionDays: 14,
          summaryGenerateTime: '21:30',
          excludedApps: ['1Password', 'Messages'],
          modelProvider: 'openai-compatible',
          modelBaseUrl: 'https://fixture.local/v1',
          visionModel: 'fixture-vision-model',
          summaryModel: 'fixture-summary-model',
          launchAtLogin: false,
        },
        seed: {
          samples: [
            {
              id: 'sample-settings-tray-1',
              status: 'captured',
              capturedAt: '2026-03-13T01:00:00.000Z',
              captureSource: 'scheduler',
              imagePath: 'screenshots/2026-03-13/sample-settings-tray-1.png',
              screenshotBody: 'fixture-image-success',
              frontmostApp: 'Code',
              windowTitle: 'settings-tray-e2e',
              analysisStatus: 'success',
            },
          ],
          activities: [
            {
              id: 'activity-settings-tray-1',
              sampleId: 'sample-settings-tray-1',
              primaryActivity: 'Coding',
              category: 'coding',
              subject: 'fixture-settings-tray',
              summary: 'Seeded activity for settings and tray e2e.',
              confidence: 0.95,
              rawModel: { fixture: true },
              createdAt: '2026-03-13T01:00:05.000Z',
            },
          ],
        },
      },
    });
    harnesses.push(harness);

    expect(harness.loadedFixture.settings?.modelBaseUrl).toBe(
      'https://fixture.local/v1',
    );
    expect(resolveRendererSurfaceFromHash('')).toBe('settings');

    const initialFormState = await loadSettingsFormState(harness.api.settings);
    const initialSettingsHtml = renderToStaticMarkup(
      createElement(SettingsPage, {
        formState: initialFormState,
      }),
    );

    expect(initialSettingsHtml).toContain('Activity Watch Settings');
    expect(initialSettingsHtml).toContain('fixture.local/v1');
    expect(initialSettingsHtml).toContain('fixture-vision-model');

    const saveResult = await persistSettingsFormState(
      harness.api.settings,
      createUpdatedSettingsFormState(initialFormState),
    );

    if (!('formState' in saveResult)) {
      throw new Error('expected successful settings persistence');
    }

    const savedSettingsHtml = renderToStaticMarkup(
      createElement(SettingsPage, {
        formState: saveResult.formState,
        saveStatus: saveResult.saveStatus,
      }),
    );

    expect(savedSettingsHtml).toContain('Settings saved.');
    expect(savedSettingsHtml).toContain('https://models.example.com/v1');
    expect(savedSettingsHtml).toContain('15');
    expect(savedSettingsHtml).toContain('Calendar');
    expect(savedSettingsHtml).toContain('checked=""');
    expect(harness.readStoredSettings()).toMatchObject({
      captureIntervalMinutes: 15,
      screenshotRetentionDays: 30,
      summaryGenerateTime: '20:45',
      excludedApps: ['Calendar', 'Mail'],
      modelBaseUrl: 'https://models.example.com/v1',
      visionModel: 'gpt-4.1',
      summaryModel: 'gpt-4.1-mini',
      launchAtLogin: true,
    });
    expect(harness.getStoredModelApiKey()).toBe('sk-fixture-existing');

    expect(harness.readTrayLabels()).toContain('Degraded: Summary failures');
    expect(harness.readTrayLabels()).toContain("Today's samples: 1 | analyzed: 1");

    await harness.clickTrayAction('action.captureNow');

    expect(harness.readTrayLabels()).toContain("Today's samples: 2 | analyzed: 1");

    await harness.clickTrayAction('action.generateSummary');

    expect(harness.readTrayLabels()).toContain('Running');
    expect(harness.hasSummaryFile('2026-03-13')).toBe(true);
    await expect(harness.readSummaryMarkdown('2026-03-13')).resolves.toContain(
      '# Daily Summary: 2026-03-13',
    );
  });
});

function createUpdatedSettingsFormState(
  formState: SettingsFormState,
): SettingsFormState {
  return {
    ...formState,
    captureIntervalMinutes: '15',
    screenshotRetentionDays: '30',
    summaryGenerateTime: '20:45',
    excludedApps: 'Calendar\nMail',
    modelBaseUrl: 'https://models.example.com/v1',
    visionModel: 'gpt-4.1',
    summaryModel: 'gpt-4.1-mini',
    launchAtLogin: true,
  };
}
