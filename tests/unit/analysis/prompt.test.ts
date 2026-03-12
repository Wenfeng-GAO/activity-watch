import { describe, expect, it } from 'vitest';

import {
  buildScreenshotAnalysisPrompt,
  type ScreenshotAnalysisPromptInput,
} from '../../../src/lib/analysis/prompt';
import { ANALYSIS_CATEGORIES } from '../../../src/lib/analysis/schema';

describe('buildScreenshotAnalysisPrompt', () => {
  it('builds prompt content from screenshot path and capture context', () => {
    const input: ScreenshotAnalysisPromptInput = {
      screenshotPath: '/tmp/activity-watch/2026-03-12T09-15-30.456Z.png',
      capturedAt: '2026-03-12T09:15:30.456Z',
      frontmostApp: 'Visual Studio Code',
      windowTitle: 'activity-watch - prompt.ts',
    };

    const prompt = buildScreenshotAnalysisPrompt(input);

    expect(prompt.imagePath).toBe(input.screenshotPath);
    expect(prompt.user).toContain('2026-03-12T09:15:30.456Z');
    expect(prompt.user).toContain('Visual Studio Code');
    expect(prompt.user).toContain('activity-watch - prompt.ts');
  });

  it('requires json-only output and approved categories', () => {
    const prompt = buildScreenshotAnalysisPrompt({
      screenshotPath: '/tmp/activity-watch/capture.png',
      capturedAt: '2026-03-12T09:15:30.456Z',
      frontmostApp: 'Terminal',
      windowTitle: null,
    });

    expect(prompt.system).toContain('Return JSON only');
    expect(prompt.system).toContain('"category"');

    for (const category of ANALYSIS_CATEGORIES) {
      expect(prompt.system).toContain(category);
    }

    expect(prompt.user).toContain('Window title: unavailable');
  });
});
