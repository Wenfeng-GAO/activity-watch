# Scheduler Bootstrap Wiring Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Start and stop the shared scheduler lifecycle controller from the main-process bootstrap once runtime readiness allows background scheduling.

**Architecture:** Extend the bootstrap dependency container with an optional scheduler lifecycle controller and a small runtime-readiness evaluator that decides whether scheduling should start for the current runtime state. Keep the readiness rule pure and local to bootstrap wiring: if the runtime state is `running` or `degraded`, bootstrap starts the scheduler after the existing participants; otherwise it leaves the scheduler idle. Teardown should always stop the scheduler after background services have been unwound so future stories can reuse one bootstrap-owned scheduler contract.

**Tech Stack:** TypeScript, NodeNext modules, Vitest

---

### Task 1: Lock bootstrap scheduler wiring in tests

**Files:**
- Modify: `tests/smoke/app-shell.test.ts`

**Step 1: Write the failing test**

Add smoke coverage that:
- bootstrap starts the injected scheduler exactly once when the runtime state is ready for scheduling
- bootstrap does not start the scheduler when runtime state is blocked (`onboarding` is enough to prove the branch)
- bootstrap stops the scheduler during `beforeQuit()`

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/smoke/app-shell.test.ts`

Expected: FAIL because bootstrap does not yet know about a scheduler lifecycle dependency.

**Step 3: Write minimal implementation**

Add the scheduler dependency and runtime-state gate to the bootstrap/dependency container, then call `scheduler.start()` and `scheduler.stop()` from the bootstrap lifecycle.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/smoke/app-shell.test.ts`

Expected: PASS

### Task 2: Re-export and verify branch quality

**Files:**
- Modify: `src/main/bootstrap.ts`
- Modify: `src/main/dependencies.ts`
- Modify: `src/main/index.ts`
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Re-export the bootstrap scheduler contract**

Expose any new public bootstrap type or helper through `src/main/index.ts` so later capture/timer stories can compose bootstrap-owned scheduler wiring through the shared main-process surface.

**Step 2: Run focused and branch-level checks**

Run:
- `npx vitest run tests/smoke/app-shell.test.ts`
- `npm run typecheck`
- `npx vitest run $(git ls-files -- 'tests/**/*.test.ts' 'tests/*.test.ts')`

Expected: PASS

**Step 3: Update Ralph tracking files**

Set `US-046.passes` to `true` in `scripts/ralph/prd.json` and append a new progress entry to `scripts/ralph/progress.txt` with files changed, checks run, and reusable learnings.

**Step 4: Commit**

```bash
git add docs/plans/2026-03-13-us-046-start-scheduler-from-bootstrap.md src/main/bootstrap.ts src/main/dependencies.ts src/main/index.ts tests/smoke/app-shell.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: start scheduler from bootstrap"
```
