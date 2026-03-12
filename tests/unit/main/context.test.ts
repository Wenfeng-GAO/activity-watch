import { describe, expect, it, vi } from 'vitest';

import {
  FRONTMOST_APP_SCRIPT,
  MACOS_OSASCRIPT_COMMAND,
  WINDOW_TITLE_SCRIPT,
  collectFrontmostAppName,
  collectWindowTitle,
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

describe('collectWindowTitle', () => {
  it('runs osascript and returns the trimmed window title', async () => {
    const runCommand = vi.fn(async () => '  Inbox - Mail\n');

    await expect(collectWindowTitle({ runCommand })).resolves.toEqual({
      windowTitle: 'Inbox - Mail',
    });

    expect(runCommand).toHaveBeenCalledWith(MACOS_OSASCRIPT_COMMAND, [
      '-e',
      WINDOW_TITLE_SCRIPT,
    ]);
  });

  it('normalizes empty command output to null', async () => {
    await expect(
      collectWindowTitle({
        runCommand: vi.fn(async () => '   \n'),
      }),
    ).resolves.toEqual({ windowTitle: null });
  });

  it('returns null when the window title command fails', async () => {
    await expect(
      collectWindowTitle({
        runCommand: vi.fn(async () => {
          throw new Error('osascript failed');
        }),
      }),
    ).resolves.toEqual({ windowTitle: null });
  });
});

describe('normalizeOptionalMacOsText', () => {
  it('returns null for missing values', () => {
    expect(normalizeOptionalMacOsText(undefined)).toBeNull();
    expect(normalizeOptionalMacOsText(null)).toBeNull();
  });
});
