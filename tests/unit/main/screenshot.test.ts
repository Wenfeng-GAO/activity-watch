import { describe, expect, it, vi } from 'vitest';

import {
  MACOS_SCREENSHOT_COMMAND,
  MacOsScreenshotError,
  captureMacOsScreenshot,
} from '../../../src/main/screenshot';

describe('captureMacOsScreenshot', () => {
  it('runs screencapture and returns the saved file path', async () => {
    const runCommand = vi.fn(async () => undefined);
    const outputPath = '/tmp/activity-watch/screenshots/2026-03-12/example.png';

    await expect(
      captureMacOsScreenshot(outputPath, { runCommand }),
    ).resolves.toBe(outputPath);

    expect(runCommand).toHaveBeenCalledWith(MACOS_SCREENSHOT_COMMAND, [
      '-x',
      outputPath,
    ]);
  });

  it('wraps command failures in a typed error', async () => {
    const cause = new Error('permission denied');
    const outputPath = '/tmp/activity-watch/screenshots/2026-03-12/example.png';

    await expect(
      captureMacOsScreenshot(outputPath, {
        runCommand: vi.fn(async () => {
          throw cause;
        }),
      }),
    ).rejects.toMatchObject({
      name: 'MacOsScreenshotError',
      code: 'macos-screenshot-failed',
      outputPath,
      cause,
    });

    await expect(
      captureMacOsScreenshot(outputPath, {
        runCommand: vi.fn(async () => {
          throw cause;
        }),
      }),
    ).rejects.toBeInstanceOf(MacOsScreenshotError);
  });
});
