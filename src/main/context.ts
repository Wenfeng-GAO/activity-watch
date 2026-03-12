import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export const MACOS_OSASCRIPT_COMMAND = '/usr/bin/osascript';
export const FRONTMOST_APP_SCRIPT =
  'tell application "System Events" to get name of first application process whose frontmost is true';
export const WINDOW_TITLE_SCRIPT =
  'tell application "System Events" to tell (first application process whose frontmost is true) to get value of attribute "AXTitle" of front window';

export type ContextCommandRunner = (
  command: string,
  args: string[],
) => Promise<string | undefined>;

export type FrontmostAppContext = {
  frontmostApp: string | null;
};

export type WindowTitleContext = {
  windowTitle: string | null;
};

async function runContextCommand(
  command: string,
  args: string[],
): Promise<string | undefined> {
  const { stdout } = await execFileAsync(command, args);
  return stdout;
}

export function normalizeOptionalMacOsText(
  value: string | null | undefined,
): string | null {
  const normalizedValue = value?.trim();

  return normalizedValue ? normalizedValue : null;
}

export async function collectFrontmostAppName(
  options: { runCommand?: ContextCommandRunner } = {},
): Promise<FrontmostAppContext> {
  const runCommand = options.runCommand ?? runContextCommand;
  const output = await runCommand(MACOS_OSASCRIPT_COMMAND, [
    '-e',
    FRONTMOST_APP_SCRIPT,
  ]);

  return {
    frontmostApp: normalizeOptionalMacOsText(output),
  };
}

export async function collectWindowTitle(
  options: { runCommand?: ContextCommandRunner } = {},
): Promise<WindowTitleContext> {
  const runCommand = options.runCommand ?? runContextCommand;

  try {
    const output = await runCommand(MACOS_OSASCRIPT_COMMAND, [
      '-e',
      WINDOW_TITLE_SCRIPT,
    ]);

    return {
      windowTitle: normalizeOptionalMacOsText(output),
    };
  } catch {
    return {
      windowTitle: null,
    };
  }
}
