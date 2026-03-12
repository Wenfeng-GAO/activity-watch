# US-025 macOS Screenshot Wrapper Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a typed macOS screenshot command wrapper that invokes `screencapture`, returns the saved file path, and exposes command failures as a dedicated error type.

**Architecture:** Add a small main-process helper under `src/main/` that uses a default async command runner backed by `node:child_process`, but allows tests to inject a fake runner so the contract is verified without taking real screenshots. Keep the public API focused on one output path plus a typed error that preserves the target path and original failure cause.

**Tech Stack:** TypeScript, Node `child_process`, Vitest

---

### Task 1: Lock the screenshot wrapper contract

**Files:**
- Create: `src/main/screenshot.ts`
- Create: `tests/unit/main/screenshot.test.ts`

**Step 1: Write the failing test**

```ts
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
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/screenshot.test.ts`
Expected: FAIL because `src/main/screenshot.ts` does not exist yet.

**Step 3: Write minimal implementation**

```ts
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

async function runScreenshotCommand(command: string, args: string[]) {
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
```

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/screenshot.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-025-macos-screenshot-wrapper.md src/main/screenshot.ts tests/unit/main/screenshot.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add macOS screenshot wrapper"
```
