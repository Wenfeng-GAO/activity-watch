import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export const MACOS_OSASCRIPT_COMMAND = '/usr/bin/osascript';
export const FRONTMOST_APP_SCRIPT =
  'tell application "System Events" to get name of first application process whose frontmost is true';

export type ContextCommandRunner = (
  command: string,
  args: string[],
) => Promise<string | undefined>;

export type FrontmostAppContext = {
  frontmostApp: string | null;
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
