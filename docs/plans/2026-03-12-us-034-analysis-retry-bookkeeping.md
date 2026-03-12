# US-034 Analysis Retry Bookkeeping Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add retry bookkeeping to the analysis queue so captured samples record attempt counts, failed analyses are retried up to three times, and exhausted samples stop re-entering the queue.

**Architecture:** Extend the existing analysis queue success-path orchestration in `src/main/analysis-queue.ts` instead of adding a second worker. Keep retry eligibility in the samples repository query layer so queue callers always receive only processable captured samples, then update attempt counts and failure state directly on the sample row after each provider/schema failure.

**Tech Stack:** TypeScript, Vitest, better-sqlite3, zod

---

### Task 1: Lock retry behavior with failing tests

**Files:**
- Modify: `tests/unit/main/analysis-queue.test.ts`
- Modify: `tests/unit/storage/samples-repository.test.ts`
- Test: `tests/unit/main/analysis-queue.test.ts`
- Test: `tests/unit/storage/samples-repository.test.ts`

**Step 1: Write the failing tests**

Add queue coverage for:
- successful analyses incrementing `analysisAttempts`
- failed analyses recording `analysisStatus = failed`, incremented attempts, and the thrown error message
- retry cutoff after the third failed attempt so later runs skip the exhausted sample

Add repository coverage for the queue selection query so it includes retry-eligible failed captured samples and excludes exhausted ones.

**Step 2: Run tests to verify they fail**

Run: `npm test -- --run tests/unit/main/analysis-queue.test.ts tests/unit/storage/samples-repository.test.ts`
Expected: FAIL because the current queue never increments attempts, never stores failure state, and the repository query only returns `pending` rows.

### Task 2: Implement the minimal retry bookkeeping

**Files:**
- Modify: `src/main/analysis-queue.ts`
- Modify: `src/lib/storage/samples-repository.ts`

**Step 3: Write minimal implementation**

Update the samples repository queue-selection query to include captured samples where:
- `analysis_status = 'pending'`
- or `analysis_status = 'failed'` and `analysis_attempts < 3`

Update the queue worker to:
- increment attempts before persisting the result of each analysis attempt
- mark success rows with `analysisStatus = 'success'`, cleared `errorMessage`, and the incremented attempt count
- catch provider / JSON parse / schema failures, then persist `analysisStatus = 'failed'`, the incremented attempt count, and a stable error message without creating an activity row

**Step 4: Run focused tests to verify they pass**

Run: `npm test -- --run tests/unit/main/analysis-queue.test.ts tests/unit/storage/samples-repository.test.ts`
Expected: PASS

### Task 3: Run project verification and Ralph bookkeeping

**Files:**
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 5: Run project checks**

Run: `npm test`
Run: `npm run typecheck`
Expected: both PASS

**Step 6: Update Ralph bookkeeping and commit**

```bash
git add docs/plans/2026-03-12-us-034-analysis-retry-bookkeeping.md src/main/analysis-queue.ts src/lib/storage/samples-repository.ts tests/unit/main/analysis-queue.test.ts tests/unit/storage/samples-repository.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add analysis retry bookkeeping"
```
