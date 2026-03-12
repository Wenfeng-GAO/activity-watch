# Persist Capture Results Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Persist captured and skipped sample facts through one main-process helper that reuses the existing samples repository contract.

**Architecture:** Keep capture gating and persistence in `src/main/capture.ts`, but leave SQLite writes inside `src/lib/storage/samples-repository.ts`. The new helper should accept a narrow discriminated union for captured versus skipped outcomes, then delegate to the existing repository insert methods.

**Tech Stack:** TypeScript, Vitest, better-sqlite3

---

### Task 1: Lock the persistence contract with an integration-style test

**Files:**
- Create: `tests/unit/main/capture-persistence.test.ts`
- Modify: `src/main/capture.ts`
- Test: `tests/unit/main/capture-persistence.test.ts`

**Step 1: Write the failing test**

```ts
import { persistCaptureResult } from '../../../src/main/capture';
```

Add one test for a captured sample and one for a skipped sample using an in-memory SQLite database plus the real samples repository.

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/capture-persistence.test.ts`
Expected: FAIL because `persistCaptureResult` does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function persistCaptureResult(
  repository: SamplesRepository,
  result: PersistCaptureResult,
): void {
  if (result.status === 'captured') {
    repository.insertCapturedSample(...);
    return;
  }

  repository.insertSkippedSample(...);
}
```

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/capture-persistence.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-028-persist-capture-results.md src/main/capture.ts tests/unit/main/capture-persistence.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: persist capture results"
```
