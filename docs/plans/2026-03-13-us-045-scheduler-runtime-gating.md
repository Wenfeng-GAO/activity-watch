# Scheduler Runtime State Gating Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Gate scheduled capture work behind the shared runtime state so onboarding, missing-permission, missing-model, and paused states skip work cleanly.

**Architecture:** Extend `src/main/scheduler.ts` with a pure helper that reads the shared runtime state and decides whether scheduled capture work should run. Keep the helper separate from bootstrap wiring so `US-046` can compose it into the real scheduler startup later without refactoring the contract. Return an explicit executed/skipped result so later schedule adapters can log or branch on the outcome without inferring from exceptions.

**Tech Stack:** TypeScript, NodeNext modules, Vitest

---

### Task 1: Lock runtime-state gating in tests

**Files:**
- Modify: `tests/unit/main/scheduler.test.ts`

**Step 1: Write the failing test**

Add coverage that:
- runs scheduled capture work when runtime state is `running`
- also runs when runtime state is `degraded`
- skips work and returns a typed skipped result for `onboarding`, `needs_permission`, `needs_model_config`, and `paused`
- does not throw when the scheduler skips work for a blocked state

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/main/scheduler.test.ts`

Expected: FAIL because the runtime-state gating helper export does not exist yet.

**Step 3: Write minimal implementation**

Add the runtime-state gating helper and public result types to `src/main/scheduler.ts`.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/main/scheduler.test.ts`

Expected: PASS

### Task 2: Re-export and verify branch quality

**Files:**
- Modify: `src/main/index.ts`
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Re-export the scheduler gating contract**

Expose the new helper and its public types through `src/main/index.ts` so later bootstrap/runtime stories can depend on the shared main-process surface.

**Step 2: Run focused and branch-level checks**

Run:
- `npx vitest run tests/unit/main/scheduler.test.ts`
- `npm run typecheck`
- `npx vitest run $(git ls-files -- 'tests/**/*.test.ts' 'tests/*.test.ts')`

Expected: PASS

**Step 3: Update Ralph tracking files**

Set `US-045.passes` to `true` in `scripts/ralph/prd.json` and append a new progress entry to `scripts/ralph/progress.txt` with files changed, checks run, and reusable learnings.

**Step 4: Commit**

```bash
git add docs/plans/2026-03-13-us-045-scheduler-runtime-gating.md src/main/scheduler.ts src/main/index.ts tests/unit/main/scheduler.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: gate scheduler by runtime state"
```
