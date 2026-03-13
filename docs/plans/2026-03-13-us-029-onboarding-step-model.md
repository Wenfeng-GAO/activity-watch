# US-029 Onboarding Step Model Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a shared onboarding step model for the approved four-step flow and a renderer navigation helper that consumes that shared model instead of hard-coded strings.

**Architecture:** Keep the onboarding step contract in `src/shared/onboarding.ts` as a typed `as const` array plus matching union type. Build renderer navigation as a small pure reducer/helper module in `src/renderer/onboarding.ts` so future onboarding pages can reuse one step order and boundary behavior without duplicating string literals.

**Tech Stack:** TypeScript, Vitest

---

### Task 1: Lock the onboarding step contract and renderer navigation

**Files:**
- Modify: `src/shared/onboarding.ts`
- Create: `src/renderer/onboarding.ts`
- Create: `tests/unit/shared/onboarding.test.ts`
- Create: `tests/unit/renderer/onboarding.test.ts`

**Step 1: Write the failing tests**

```ts
import { describe, expect, it } from 'vitest';

import {
  ACTIVITY_WATCH_ONBOARDING_STEPS,
  type ActivityWatchOnboardingStep,
} from '../../../src/shared/onboarding.js';

describe('onboarding step model', () => {
  it('defines the approved onboarding steps in order', () => {
    const steps = [
      'welcome',
      'permissions',
      'model',
      'review',
    ] satisfies ActivityWatchOnboardingStep[];

    expect(ACTIVITY_WATCH_ONBOARDING_STEPS).toEqual(steps);
  });
});
```

```ts
import { describe, expect, it } from 'vitest';

import {
  createDefaultOnboardingStep,
  reduceOnboardingStep,
} from '../../../src/renderer/onboarding.js';

describe('renderer onboarding navigation', () => {
  it('starts from the first shared onboarding step', () => {
    expect(createDefaultOnboardingStep()).toBe('welcome');
  });

  it('moves forward and backward using the shared step order', () => {
    expect(reduceOnboardingStep('welcome', { type: 'next' })).toBe('permissions');
    expect(reduceOnboardingStep('model', { type: 'previous' })).toBe('permissions');
  });
});
```

**Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/unit/shared/onboarding.test.ts tests/unit/renderer/onboarding.test.ts`
Expected: FAIL because the onboarding step contract and renderer navigation helpers do not exist yet.

**Step 3: Write minimal implementation**

Add the shared onboarding step `as const` array and union type to `src/shared/onboarding.ts`, then add a pure renderer helper module that derives its default step and next/previous transitions from that shared array.

**Step 4: Run tests to verify they pass**

Run:

```bash
npx vitest run tests/unit/shared/onboarding.test.ts tests/unit/renderer/onboarding.test.ts
npm run typecheck
```

Expected: both commands pass.

**Step 5: Commit**

```bash
git add docs/plans/2026-03-13-us-029-onboarding-step-model.md src/shared/onboarding.ts src/renderer/onboarding.ts tests/unit/shared/onboarding.test.ts tests/unit/renderer/onboarding.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add onboarding step model"
```
