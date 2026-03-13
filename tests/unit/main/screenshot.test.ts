import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  MACOS_SCREENSHOT_COMMAND,
  MacOsScreenshotError,
  captureMacOsScreenshot,
  writeTimestampedScreenshotFile,
} from '../../../src/main/screenshot';

describe('captureMacOsScreenshot', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(
      tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
    );
  });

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

  it('writes the screenshot file to a timestamped screenshots directory', async () => {
    const workspaceDir = await mkdtemp(path.join(tmpdir(), 'aw-screenshot-'));
    tempDirs.push(workspaceDir);

    const screenshotsDir = path.join(workspaceDir, 'screenshots');
    const capturedAt = new Date('2026-03-12T09:15:30.456Z');
    const expectedPath = path.join(
      screenshotsDir,
      '2026-03-12',
      '2026-03-12T09-15-30.456Z.png',
    );
    const runCommand = vi.fn(async (_command: string, args: string[]) => {
      await writeFile(args[1]!, 'screenshot-bytes');
    });

    await expect(
      writeTimestampedScreenshotFile({
        screenshotsDir,
        capturedAt,
        runCommand,
      }),
    ).resolves.toBe(expectedPath);

    expect(runCommand).toHaveBeenCalledWith(MACOS_SCREENSHOT_COMMAND, [
      '-x',
      expectedPath,
    ]);
    expect(existsSync(expectedPath)).toBe(true);
  });
});
