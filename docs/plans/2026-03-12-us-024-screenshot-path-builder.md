# US-024 Screenshot Path Builder Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add pure helpers that derive screenshot day directories and file paths from a capture timestamp, keeping disk layout stable for later screenshot and cleanup stories.

**Architecture:** Extend `src/lib/utils/paths.ts` with timestamp-based screenshot path builders so the existing app-data path helpers remain the single place that defines filesystem layout. Keep the helpers pure and deterministic, formatting a UTC ISO timestamp into a day directory plus a filename-safe timestamp segment.

**Tech Stack:** TypeScript, Vitest

---

### Task 1: Lock the screenshot path contract

**Files:**
- Modify: `src/lib/utils/paths.ts`
- Create: `tests/unit/utils/screenshot-paths.test.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';

import {
  buildScreenshotDayDir,
  buildScreenshotFilePath,
} from '../../../src/lib/utils/paths';

describe('screenshot paths', () => {
  it('builds a day-based screenshot directory from the capture timestamp', () => {
    expect(
      buildScreenshotDayDir(
        '/tmp/activity-watch/screenshots',
        new Date('2026-03-12T09:15:30.456Z'),
      ),
    ).toBe('/tmp/activity-watch/screenshots/2026-03-12');
  });

  it('builds a deterministic screenshot file path under the day directory', () => {
    expect(
      buildScreenshotFilePath(
        '/tmp/activity-watch/screenshots',
        new Date('2026-03-12T09:15:30.456Z'),
      ),
    ).toBe('/tmp/activity-watch/screenshots/2026-03-12/2026-03-12T09-15-30.456Z.png');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/utils/screenshot-paths.test.ts`
Expected: FAIL because the new helpers do not exist yet.

**Step 3: Write minimal implementation**

```ts
export function buildScreenshotDayDir(
  screenshotsDir: string,
  capturedAt: Date,
): string {
  return `${trimTrailingSeparators(screenshotsDir)}/${capturedAt
    .toISOString()
    .slice(0, 10)}`;
}

export function buildScreenshotFilePath(
  screenshotsDir: string,
  capturedAt: Date,
): string {
  const iso = capturedAt.toISOString().replace(/:/g, '-');
  return `${buildScreenshotDayDir(screenshotsDir, capturedAt)}/${iso}.png`;
}
```

Then add one normalization assertion so trailing slashes in the base screenshots directory do not leak into generated paths.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/utils/screenshot-paths.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-024-screenshot-path-builder.md src/lib/utils/paths.ts tests/unit/utils/screenshot-paths.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add screenshot path builder"
```
