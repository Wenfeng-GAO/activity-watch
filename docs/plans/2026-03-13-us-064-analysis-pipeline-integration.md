# Analysis Pipeline Integration Test Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add one dedicated integration test that locks the pending-sample-to-activity analysis pipeline without depending on later summary generation behavior.

**Architecture:** Reuse the existing repositories plus `processPendingAnalyses()` against a real SQLite database. Keep the new coverage focused on one pending captured sample, one non-runnable sample, provider execution through an injected input builder, persisted activity output, and sample status transitions so the test protects the core analysis pipeline contract directly.

**Tech Stack:** TypeScript, Vitest, better-sqlite3, Node `fs/promises`

---

### Task 1: Add focused analysis pipeline integration coverage

**Files:**
- Create: `tests/integration/analysis-pipeline.test.ts`
- Reference: `src/main/analysis-queue.ts`
- Reference: `src/main/activity-persistence.ts`
- Reference: `src/main/analysis-executor.ts`
- Reference: `src/lib/storage/samples-repository.ts`
- Reference: `src/lib/storage/activities-repository.ts`

**Step 1: Write the failing test**

Add `tests/integration/analysis-pipeline.test.ts` with one Vitest case that:
- creates a temporary workspace and real SQLite database
- inserts one pending captured sample and one non-runnable sample
- runs `processPendingAnalyses()` with injected provider and provider-input doubles
- expects only the pending sample to be processed
- asserts provider input, persisted activity row, and updated sample analysis status

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/integration/analysis-pipeline.test.ts`
Expected: FAIL because the new integration test or any newly asserted contract is not implemented yet.

**Step 3: Write minimal implementation**

Make the smallest production/test changes needed so the integration test passes while preserving the current queue/executor/persistence layering.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/integration/analysis-pipeline.test.ts`
Expected: PASS

### Task 2: Run story-level and branch-level verification

**Files:**
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Run focused regression checks**

Run: `npx vitest run tests/integration/analysis-pipeline.test.ts tests/unit/main/analysis-queue.test.ts tests/unit/main/analysis-executor.test.ts tests/unit/main/activity-persistence.test.ts`
Expected: PASS

**Step 2: Run typecheck**

Run: `npm run typecheck`
Expected: PASS

**Step 3: Run tracked branch-level test suite**

Run: `npx vitest run $(git ls-files -- 'tests/**/*.test.ts' 'tests/*.test.ts')`
Expected: PASS

**Step 4: Update Ralph tracking files**

Mark `US-064` as passed in `scripts/ralph/prd.json` and append the implementation log entry to `scripts/ralph/progress.txt`.

**Step 5: Commit**

```bash
git add docs/plans/2026-03-13-us-064-analysis-pipeline-integration.md tests/integration/analysis-pipeline.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "test: add analysis pipeline integration coverage"
```
