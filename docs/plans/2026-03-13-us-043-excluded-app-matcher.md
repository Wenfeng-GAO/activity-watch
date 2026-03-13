# Excluded App Matcher Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Extract excluded-app matching into a dedicated main-process helper and make capture decisions treat app names case-insensitively.

**Architecture:** Introduce one pure matcher module in `src/main/` that accepts the current frontmost app name plus the configured excluded-app list and returns a boolean. Keep `src/main/capture.ts` responsible only for pause/excluded sequencing by delegating to the matcher, and verify both the matcher contract and the capture integration with focused Vitest coverage.

**Tech Stack:** TypeScript, NodeNext modules, Vitest

---

### Task 1: Lock the excluded-app matching behavior in tests

**Files:**
- Create: `tests/unit/main/excluded-app-matcher.test.ts`
- Modify: `tests/unit/main/capture.test.ts`

**Step 1: Write the failing test**

Add assertions that:
- a dedicated matcher returns `true` when `frontmostApp` differs from an excluded app only by case.
- the capture guard still returns `{ skip: true, reason: 'excluded-app' }` when the frontmost app casing differs from the configured excluded app.

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/main/excluded-app-matcher.test.ts tests/unit/main/capture.test.ts`

Expected: FAIL because the matcher module does not exist yet and `capture.ts` still uses a case-sensitive `includes()` check.

**Step 3: Write minimal implementation**

Create `src/main/excluded-app-matcher.ts` with a pure boolean helper and have `src/main/capture.ts` call it.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/main/excluded-app-matcher.test.ts tests/unit/main/capture.test.ts`

Expected: PASS

### Task 2: Re-export and verify branch quality

**Files:**
- Modify: `src/main/index.ts`
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Re-export the matcher**

Expose the matcher and its input type through `src/main/index.ts` so future stories can consume the public main-process surface instead of importing module internals.

**Step 2: Run focused and branch-level checks**

Run:
- `npm run typecheck`
- `npx vitest run $(git ls-files -- 'tests/**/*.test.ts' 'tests/*.test.ts')`

Expected: PASS

**Step 3: Update Ralph tracking files**

Set `US-043.passes` to `true` in `scripts/ralph/prd.json` and append a new progress entry to `scripts/ralph/progress.txt` with files changed, checks run, and reusable learnings.

**Step 4: Commit**

```bash
git add docs/plans/2026-03-13-us-043-excluded-app-matcher.md src/main/excluded-app-matcher.ts src/main/capture.ts src/main/index.ts tests/unit/main/excluded-app-matcher.test.ts tests/unit/main/capture.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add excluded app matcher"
```
