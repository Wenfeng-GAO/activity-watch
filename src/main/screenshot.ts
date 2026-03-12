import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export const MACOS_SCREENSHOT_COMMAND = '/usr/sbin/screencapture';

export type ScreenshotCommandRunner = (
  command: string,
  args: string[],
) => Promise<void>;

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
