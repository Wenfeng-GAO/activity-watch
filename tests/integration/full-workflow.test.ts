import { afterEach, describe, expect, it } from 'vitest';

import {
  createFullWorkflowE2eHarness,
  type ActivityWatchFullWorkflowE2eHarness,
} from './helpers/full-workflow-harness.js';

describe('full workflow integration', () => {
  const harnesses: ActivityWatchFullWorkflowE2eHarness[] = [];
  const originalTimeZone = process.env.TZ;

  afterEach(async () => {
    process.env.TZ = originalTimeZone;
    await Promise.all(harnesses.splice(0).map((harness) => harness.cleanup()));
  });

  it('runs the primary workflow from manual capture through analysis and summary output', async () => {
    process.env.TZ = 'Asia/Shanghai';

    const harness = await createFullWorkflowE2eHarness({
      fixture: {
        settings: {
          captureIntervalMinutes: 5,
          screenshotRetentionDays: 14,
          summaryGenerateTime: '21:30',
          excludedApps: ['1Password'],
          modelProvider: 'openai-compatible',
          modelBaseUrl: 'https://fixture.local/v1',
          visionModel: 'fixture-vision-model',
          summaryModel: 'fixture-summary-model',
          launchAtLogin: false,
        },
        provider: {
          responses: [
            {
              screenshotPath:
                'screenshots/2026-03-13/manual-capture-primary-workflow.png',
              rawText: JSON.stringify({
                primary_activity: 'Coding',
                category: 'coding',
                secondary_activity: null,
                subject: 'full workflow',
                summary: 'Validated capture, analysis, and summary generation.',
                confidence: 0.94,
                evidence: ['Manual capture action', 'Fixture-backed provider'],
              }),
            },
          ],
        },
      },
    });
    harnesses.push(harness);

    const result = await harness.runPrimaryWorkflow();

    expect(result.capture.status).toBe('captured');
    expect(result.capture.captureSource).toBe('manual');
    expect(result.analysis.processedSampleIds).toEqual([
      'manual-capture-primary-workflow',
    ]);
    expect(result.summary).toEqual({
      day: '2026-03-13',
      summaryId: 'summary-2026-03-13',
      markdownPath: harness.getSummaryPath('2026-03-13'),
      inputSampleCount: 1,
    });

    expect(harness.readCapturedSamples()).toEqual([
      expect.objectContaining({
        id: 'manual-capture-primary-workflow',
        captureSource: 'manual',
        analysisStatus: 'success',
        frontmostApp: 'Code',
        windowTitle: 'full-workflow.test.ts',
      }),
    ]);
    expect(harness.readActivitiesByDay('2026-03-13')).toEqual([
      expect.objectContaining({
        sampleId: 'manual-capture-primary-workflow',
        category: 'coding',
        subject: 'full workflow',
        summary: 'Validated capture, analysis, and summary generation.',
      }),
    ]);
    expect(harness.readStoredSummary('2026-03-13')).toEqual(
      expect.objectContaining({
        day: '2026-03-13',
        status: 'success',
        inputSampleCount: 1,
      }),
    );
    await expect(harness.readSummaryMarkdown('2026-03-13')).resolves.toContain(
      '# Daily Summary: 2026-03-13',
    );
    await expect(harness.readSummaryMarkdown('2026-03-13')).resolves.toContain(
      'full workflow',
    );
  });
});
