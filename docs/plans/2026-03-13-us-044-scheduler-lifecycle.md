# Scheduler Lifecycle Controller Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add one main-process scheduler lifecycle controller that starts and stops capture, analysis, and summary schedules through explicit handles.

**Architecture:** Extend `src/main/scheduler.ts` from a pure timing helper into a small lifecycle module. The controller will accept three injected schedule starters, cache the returned stop handles on `start()`, no-op on repeated `start()`, and stop all active handles exactly once on `stop()`. Keep bootstrap wiring out of scope so `US-046` can compose this controller later without reworking the contract.

**Tech Stack:** TypeScript, NodeNext modules, Vitest

---

### Task 1: Lock the lifecycle contract in tests

**Files:**
- Modify: `tests/unit/main/scheduler.test.ts`

**Step 1: Write the failing test**

Add assertions that:
- `createSchedulerLifecycleController()` starts `capture`, `analysis`, and `summary` schedules in order.
- each schedule starter returns an explicit stop handle that the controller calls during `stop()`.
- repeated `start()` calls do not register duplicate schedules.
- repeated `stop()` calls after teardown do nothing.

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/main/scheduler.test.ts`

Expected: FAIL because the lifecycle controller export does not exist yet.

**Step 3: Write minimal implementation**

Add the lifecycle controller to `src/main/scheduler.ts` while preserving `computeNextCaptureAt()`.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/main/scheduler.test.ts`

Expected: PASS

### Task 2: Re-export and verify branch quality

**Files:**
- Modify: `src/main/index.ts`
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Re-export the scheduler contract**

Expose the lifecycle controller and its public types through `src/main/index.ts` so later bootstrap and runtime stories can depend on the shared main-process surface.

**Step 2: Run focused and branch-level checks**

Run:
- `npx vitest run tests/unit/main/scheduler.test.ts`
- `npm run typecheck`
- `npx vitest run $(git ls-files -- 'tests/**/*.test.ts' 'tests/*.test.ts')`

Expected: PASS

**Step 3: Update Ralph tracking files**

Set `US-044.passes` to `true` in `scripts/ralph/prd.json` and append a new progress entry to `scripts/ralph/progress.txt` with files changed, checks run, and reusable learnings.

**Step 4: Commit**

```bash
git add docs/plans/2026-03-13-us-044-scheduler-lifecycle.md src/main/scheduler.ts src/main/index.ts tests/unit/main/scheduler.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add scheduler lifecycle controller"
```
