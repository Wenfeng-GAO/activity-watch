import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { promisify } from 'node:util';

import {
  buildScreenshotDayDir,
  buildScreenshotFilePath,
} from '../lib/utils/paths.js';

const execFileAsync = promisify(execFile);

export const MACOS_SCREENSHOT_COMMAND = '/usr/sbin/screencapture';

export type ScreenshotCommandRunner = (
  command: string,
  args: string[],
) => Promise<void>;

export type ScreenshotFileSystem = {
  mkdir(dir: string, options?: { recursive?: boolean }): Promise<unknown>;
  readFile(filePath: string): Promise<Buffer>;
};

export type WriteTimestampedScreenshotFileInput = {
  screenshotsDir: string;
  capturedAt: Date;
  runCommand?: ScreenshotCommandRunner;
  fs?: ScreenshotFileSystem;
};

export class MacOsScreenshotError extends Error {
  readonly code = 'macos-screenshot-failed';

  constructor(
    readonly outputPath: string,
    options: { cause: unknown },
  ) {
    super(`Failed to capture screenshot to ${outputPath}`, options);
    this.name = 'MacOsScreenshotError';
  }
}

async function runScreenshotCommand(
  command: string,
  args: string[],
): Promise<void> {
  await execFileAsync(command, args);
}

export async function captureMacOsScreenshot(
  outputPath: string,
  options: { runCommand?: ScreenshotCommandRunner } = {},
): Promise<string> {
  const runCommand = options.runCommand ?? runScreenshotCommand;

  try {
    await runCommand(MACOS_SCREENSHOT_COMMAND, ['-x', outputPath]);
    return outputPath;
  } catch (error) {
    throw new MacOsScreenshotError(outputPath, { cause: error });
  }
}

export async function writeTimestampedScreenshotFile(
  input: WriteTimestampedScreenshotFileInput,
): Promise<string> {
  const fs = input.fs ?? {
    mkdir,
    readFile,
  };
  const dayDir = buildScreenshotDayDir(input.screenshotsDir, input.capturedAt);
  const outputPath = buildScreenshotFilePath(
    input.screenshotsDir,
    input.capturedAt,
  );

  await fs.mkdir(dayDir, { recursive: true });

  return captureMacOsScreenshot(outputPath, {
    runCommand: input.runCommand,
  });
}

export async function createScreenshotSha256(
  imagePath: string,
  options: { fs?: Pick<ScreenshotFileSystem, 'readFile'> } = {},
): Promise<string> {
  const fs = options.fs ?? { readFile };
  const contents = await fs.readFile(imagePath);

  return createHash('sha256').update(contents).digest('hex');
}
