# Delete Today Data Workflow Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add one controlled main-process action that deletes today's screenshots plus related sample, activity, and summary data.

**Architecture:** Keep deletion orchestration in a dedicated main-process action helper. Add minimal repository delete/query contracts for time-ranged samples, sample-linked activities, and per-day summaries. Expose the action through the shared runtime action surfaces so tray and renderer can reuse one contract.

**Tech Stack:** TypeScript, Vitest, better-sqlite3, Node `fs/promises`

---

### Task 1: Lock the delete-today workflow contract with tests

**Files:**
- Create: `tests/unit/main/delete-today-data.test.ts`
- Modify: `tests/unit/main/runtime-actions-ipc.test.ts`
- Modify: `tests/unit/preload/index.test.ts`
- Modify: `tests/unit/main/tray.test.ts`
- Modify: `tests/unit/main/electron-menu.test.ts`

**Step 1: Write the failing test**

Add `tests/unit/main/delete-today-data.test.ts` that expects a `createDeleteTodayDataAction()` helper which:
- computes today's local sample window from an injected clock
- deletes today's sample-linked activities first, then samples
- deletes screenshot and summary files while tolerating missing files
- logs a structured outcome
- returns deleted ids/counts and the local day string

Update runtime-action, preload, tray, and Electron menu tests to expect a new shared `deleteTodayData` action surface.

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/main/delete-today-data.test.ts tests/unit/main/runtime-actions-ipc.test.ts tests/unit/preload/index.test.ts tests/unit/main/tray.test.ts tests/unit/main/electron-menu.test.ts`
Expected: FAIL because the delete-today action and shared wiring do not exist yet.

**Step 3: Write minimal implementation**

Add the new action helper, extend repository contracts, export the public surface from `src/main/index.ts`, and wire the action through shared IPC/preload/tray layers.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/main/delete-today-data.test.ts tests/unit/main/runtime-actions-ipc.test.ts tests/unit/preload/index.test.ts tests/unit/main/tray.test.ts tests/unit/main/electron-menu.test.ts`
Expected: PASS

### Task 2: Run story-level and branch-level verification

**Files:**
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Run focused regression checks**

Run: `npx vitest run tests/unit/main/delete-today-data.test.ts tests/unit/storage/samples-repository.test.ts tests/unit/storage/activities-repository.test.ts tests/unit/storage/daily-summaries-repository.test.ts tests/unit/main/runtime-actions-ipc.test.ts tests/unit/preload/index.test.ts tests/unit/main/tray.test.ts tests/unit/main/electron-menu.test.ts`
Expected: PASS

**Step 2: Run typecheck**

Run: `npm run typecheck`
Expected: PASS

**Step 3: Run tracked branch-level test suite**

Run: `npx vitest run $(git ls-files -- 'tests/**/*.test.ts' 'tests/*.test.ts')`
Expected: PASS

**Step 4: Update Ralph tracking files**

Mark `US-074` as passed in `scripts/ralph/prd.json` and append the implementation log entry to `scripts/ralph/progress.txt`.

**Step 5: Commit**

```bash
git add docs/plans/2026-03-13-us-074-delete-today-data-workflow-design.md docs/plans/2026-03-13-us-074-delete-today-data-workflow.md src/main src/shared/ipc.ts src/preload/index.ts src/lib/storage tests/unit/main tests/unit/storage scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add delete today data workflow"
```
