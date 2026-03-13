# Default Excluded Apps Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a built-in sensitive-app excluded list to default settings and make sure renderer defaults surface that list in settings/onboarding review values.

**Architecture:** Keep the source of truth in `src/lib/domain/config.ts` by changing only the default `excludedApps` array. Let existing renderer helpers derive their defaults from `createDefaultSettings()` so one config change flows through settings and onboarding review automatically. Verify behavior with focused unit tests before changing production code.

**Tech Stack:** TypeScript, React renderer helpers, Vitest

---

### Task 1: Lock the default excluded-app behavior in tests

**Files:**
- Modify: `tests/unit/config/settings.test.ts`
- Modify: `tests/unit/renderer/onboarding.test.ts`
- Modify: `tests/unit/renderer/settings-page.test.ts`

**Step 1: Write the failing test**

Add assertions that:
- `createDefaultSettings()` returns a non-empty built-in excluded-app list with common sensitive apps.
- `createDefaultOnboardingReviewSettings()` exposes the same excluded-app defaults.
- `createDefaultSettingsFormState()` renders those defaults into the settings textarea value.

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/config/settings.test.ts tests/unit/renderer/onboarding.test.ts tests/unit/renderer/settings-page.test.ts`

Expected: FAIL because defaults still use an empty excluded-app array.

**Step 3: Write minimal implementation**

Update `src/lib/domain/config.ts` so `DEFAULT_SETTINGS.excludedApps` contains the chosen built-in sensitive apps list.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/config/settings.test.ts tests/unit/renderer/onboarding.test.ts tests/unit/renderer/settings-page.test.ts`

Expected: PASS

### Task 2: Verify branch quality and record the story

**Files:**
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Run focused and branch-level checks**

Run:
- `npm run typecheck`
- `npx vitest run $(git ls-files -- 'tests/**/*.test.ts' 'tests/*.test.ts')`

Expected: PASS

**Step 2: Update Ralph tracking files**

Set `US-042.passes` to `true` in `scripts/ralph/prd.json` and append a new progress entry to `scripts/ralph/progress.txt` with files changed, checks run, and reusable learnings.

**Step 3: Commit**

```bash
git add docs/plans/2026-03-13-us-042-default-excluded-apps.md src/lib/domain/config.ts tests/unit/config/settings.test.ts tests/unit/renderer/onboarding.test.ts tests/unit/renderer/settings-page.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add default excluded apps"
```
