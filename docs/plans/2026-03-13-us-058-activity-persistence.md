# US-058 Activity Persistence Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Persist a successful screenshot-analysis result into the activities table with one dedicated main-process helper so downstream timeline and summary stories can reuse a stable contract.

**Architecture:** Keep `executeSampleAnalysis()` focused on provider execution, schema validation, normalization, and sample status updates. Add a sibling main-process helper that accepts one successful execution result plus an injected activity-id seam and writes the linked activity row with both normalized fields and raw model output, then let the queue compose that helper instead of building activity rows inline.

**Tech Stack:** TypeScript, Vitest, SQLite repositories, Electron main-process modules, NodeNext imports

---

### Task 1: Lock the activity persistence contract

**Files:**
- Create: `docs/plans/2026-03-13-us-058-activity-persistence.md`
- Create: `tests/unit/main/activity-persistence.test.ts`

**Step 1: Write the failing test**

Add coverage that a successful analysis result persists one activity row linked to the originating sample and preserves both normalized fields and the raw model payload.

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/main/activity-persistence.test.ts`
Expected: FAIL because the dedicated helper module does not exist yet.

**Step 3: Write minimal implementation**

Implement `src/main/activity-persistence.ts` with one helper that maps `ExecuteSampleAnalysisSuccessResult` into `ActivitiesRepository.create()`.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/main/activity-persistence.test.ts`
Expected: PASS

### Task 2: Compose queue processing through the helper

**Files:**
- Modify: `src/main/analysis-queue.ts`
- Modify: `src/main/index.ts`
- Modify: `tests/unit/main/analysis-queue.test.ts`
- Modify: `tests/integration/daily-workflow.test.ts`

**Step 1: Write the failing test**

Keep or extend queue/integration coverage so successful pending analysis still creates one activity row through the public queue flow.

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/main/analysis-queue.test.ts tests/integration/daily-workflow.test.ts`
Expected: FAIL if queue wiring or public exports are incomplete after the helper extraction.

**Step 3: Write minimal implementation**

Update `processPendingAnalyses()` to delegate activity creation to the new helper and re-export the helper from `src/main/index.ts`.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/main/activity-persistence.test.ts tests/unit/main/analysis-queue.test.ts tests/integration/daily-workflow.test.ts`
Expected: PASS

### Task 3: Verify story completion and record Ralph progress

**Files:**
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Run the required checks**

Run: `npm run typecheck`
Run: `npm test`
Expected: PASS on the local default branch

**Step 2: Record story completion**

Set `US-058.passes` to `true` in `scripts/ralph/prd.json` and append verification evidence plus reusable learnings to `scripts/ralph/progress.txt`.
