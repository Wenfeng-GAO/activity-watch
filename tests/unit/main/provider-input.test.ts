import { describe, expect, it, vi } from 'vitest';

import { buildScreenshotAnalysisProviderInput } from '../../../src/main/provider-input';

describe('buildScreenshotAnalysisProviderInput', () => {
  it('loads screenshot bytes and capture context into a provider-ready input', async () => {
    const readFile = vi.fn(async () => Buffer.from('png-bytes'));

    await expect(
      buildScreenshotAnalysisProviderInput(
        {
          screenshotPath: '/tmp/activity-watch/2026-03-13T10-15-30.456Z.png',
          capturedAt: '2026-03-13T10:15:30.456Z',
          frontmostApp: 'Visual Studio Code',
          windowTitle: 'activity-watch - provider-input.ts',
        },
        { readFile },
      ),
    ).resolves.toEqual({
      system: expect.stringContaining('Return JSON only'),
      user: expect.stringContaining('Frontmost app: Visual Studio Code'),
      screenshot: {
        path: '/tmp/activity-watch/2026-03-13T10-15-30.456Z.png',
        mediaType: 'image/png',
        bytes: Buffer.from('png-bytes'),
      },
      context: {
        capturedAt: '2026-03-13T10:15:30.456Z',
        frontmostApp: 'Visual Studio Code',
        windowTitle: 'activity-watch - provider-input.ts',
      },
    });

    expect(readFile).toHaveBeenCalledWith(
      '/tmp/activity-watch/2026-03-13T10-15-30.456Z.png',
    );
  });
});
