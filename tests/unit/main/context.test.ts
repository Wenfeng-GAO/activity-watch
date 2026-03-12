import { describe, expect, it, vi } from 'vitest';

import {
  FRONTMOST_APP_SCRIPT,
  MACOS_OSASCRIPT_COMMAND,
  collectFrontmostAppName,
  normalizeOptionalMacOsText,
} from '../../../src/main/context';

describe('collectFrontmostAppName', () => {
  it('runs osascript and returns the trimmed frontmost app name', async () => {
    const runCommand = vi.fn(async () => '  Visual Studio Code\n');

    await expect(
      collectFrontmostAppName({ runCommand }),
    ).resolves.toEqual({ frontmostApp: 'Visual Studio Code' });

    expect(runCommand).toHaveBeenCalledWith(MACOS_OSASCRIPT_COMMAND, [
      '-e',
      FRONTMOST_APP_SCRIPT,
    ]);
  });

  it('normalizes empty command output to null', async () => {
    await expect(
      collectFrontmostAppName({
        runCommand: vi.fn(async () => '   \n'),
      }),
    ).resolves.toEqual({ frontmostApp: null });
  });
});

describe('normalizeOptionalMacOsText', () => {
  it('returns null for missing values', () => {
    expect(normalizeOptionalMacOsText(undefined)).toBeNull();
    expect(normalizeOptionalMacOsText(null)).toBeNull();
  });
});
