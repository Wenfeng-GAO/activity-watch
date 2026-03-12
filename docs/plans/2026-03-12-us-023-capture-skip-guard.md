# US-023 Capture Skip Guard Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a pure guard helper that decides whether a capture should be skipped because the app is currently paused or the frontmost app is excluded.

**Architecture:** Keep the initial capture guard in `src/main/capture.ts` as a small pure function over explicit inputs so scheduler and future capture orchestration can reuse it. Return a typed skip result with stable reasons, prioritizing active pause windows before excluded-app checks.

**Tech Stack:** TypeScript, Vitest

---

### Task 1: Lock the capture guard contract

**Files:**
- Create: `tests/unit/main/capture.test.ts`
- Create: `src/main/capture.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';

import { shouldSkipCapture } from '../../../src/main/capture';

describe('capture guard', () => {
  it('skips capture when the app is paused', () => {
    const result = shouldSkipCapture({
      now: new Date('2026-03-12T09:00:00.000Z'),
      pauseUntil: new Date('2026-03-12T09:30:00.000Z'),
      frontmostApp: 'Finder',
      excludedApps: [],
    });

    expect(result).toEqual({ skip: true, reason: 'paused' });
  });

  it('skips capture when the frontmost app is excluded', () => {
    const result = shouldSkipCapture({
      now: new Date('2026-03-12T09:00:00.000Z'),
      pauseUntil: null,
      frontmostApp: '1Password',
      excludedApps: ['1Password'],
    });

    expect(result).toEqual({ skip: true, reason: 'excluded-app' });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/capture.test.ts`
Expected: FAIL because `src/main/capture.ts` does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function shouldSkipCapture(input: {
  now: Date;
  pauseUntil: Date | null;
  frontmostApp: string | null;
  excludedApps: string[];
}) {
  if (input.pauseUntil && input.now < input.pauseUntil) {
    return { skip: true, reason: 'paused' as const };
  }

  if (
    input.frontmostApp !== null &&
    input.excludedApps.includes(input.frontmostApp)
  ) {
    return { skip: true, reason: 'excluded-app' as const };
  }

  return { skip: false as const };
}
```

Then add one non-skip expectation so future capture orchestration can branch on a stable false result.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/capture.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-023-capture-skip-guard.md src/main/capture.ts tests/unit/main/capture.test.ts
git commit -m "feat: add capture skip guard"
```
