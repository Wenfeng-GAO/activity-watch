# Activity Watch Productization Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Turn the current prototype into a runnable macOS menubar app that users can launch, configure, leave running in the background, and receive daily Markdown summaries from.

**Architecture:** Keep product orchestration in the Electron main process, keep renderer windows thin, and move runtime state transitions through explicit services for settings, permissions, capture, analysis, summary, and cleanup. Deliver the product in milestone order so the app can become installable and useful before adding polish.

**Tech Stack:** Electron, electron-vite, TypeScript, React, better-sqlite3, Vitest, Playwright/manual browser checks, macOS Keychain and launch-at-login integration.

---

### Task 1: Baseline Productization Docs

**Files:**
- Create: `docs/plans/2026-03-12-activity-watch-productization-design.md`
- Create: `docs/plans/2026-03-12-activity-watch-productization.md`
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Write the productization design doc**

Describe scope, UX, runtime architecture, storage, privacy, packaging target, and story sizing policy.

**Step 2: Write the implementation plan**

Break the productization work into milestones and focused execution tasks.

**Step 3: Rewrite the Ralph PRD**

Archive the completed v1 run, reset progress, and create a new productization story list.

**Step 4: Validate formatting**

Run:

```bash
python3 -m json.tool scripts/ralph/prd.json >/dev/null
```

Expected: command exits successfully.

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-activity-watch-productization-design.md docs/plans/2026-03-12-activity-watch-productization.md scripts/ralph/archive scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "docs: add activity watch productization plan"
```

### Task 2: Real Electron App Bootstrap

**Files:**
- Modify: `src/main/index.ts`
- Create: `tests/unit/main/index.test.ts`

**Step 1: Write the failing test**

Assert the main entry exposes or wires a real app bootstrap contract instead of only returning static config.

**Step 2: Run the test to verify it fails**

```bash
npm test -- --run tests/unit/main/index.test.ts
```

**Step 3: Implement minimal bootstrap**

Add app startup wiring for lifecycle, tray setup, and window/service registration boundaries.

**Step 4: Run verification**

```bash
npm test -- --run tests/unit/main/index.test.ts
npm run typecheck
```

**Step 5: Commit**

```bash
git add src/main/index.ts tests/unit/main/index.test.ts
git commit -m "feat: bootstrap the electron app shell"
```

### Task 3: Productize by Milestone

Implement the new Ralph stories in dependency order:

1. Real shell and window management
2. Onboarding and settings
3. Capture loop and skip policy
4. Analysis queue and retries
5. Daily summaries
6. Packaging and user documentation

For every story, keep the TDD loop explicit:

1. Write the failing test or browser/manual verification target
2. Run the focused failing check
3. Implement the smallest change
4. Re-run focused checks
5. Re-run broader `npm test` and `npm run typecheck` when the story changes shared code
6. Commit on `main`

### Task 4: Final Product Acceptance

**Files:**
- Modify: `README.md`
- Create: `docs/user-guide.md`
- Create: `tests/e2e/*.spec.ts` as needed

**Step 1: Add user-facing instructions**

Document install, first run, permissions, model config, menubar actions, data directory, and troubleshooting.

**Step 2: Add product-level verification**

Cover renderer UI with browser automation, add Electron-level end-to-end smoke coverage, and document manual Electron checks for tray, permissions, capture, and summary generation.

**Step 3: Run the release candidate checks**

```bash
npm test
npm run typecheck
npm run build
```

Expected: all commands pass.

**Step 4: Commit**

```bash
git add README.md docs/user-guide.md tests/e2e
git commit -m "docs: add product user guide and acceptance checks"
```

### Task 5: End-to-End Product Validation

**Files:**
- Create: `tests/e2e/onboarding.spec.ts`
- Create: `tests/e2e/settings.spec.ts`
- Create: `tests/e2e/full-workflow.spec.ts`
- Modify: `package.json`

**Step 1: Add test harness support**

Expose deterministic mock services or fixture mode so end-to-end tests can drive onboarding, tray actions, capture, analysis, and summary generation without relying on real external APIs.

**Step 2: Add onboarding and settings E2E**

Run browser or Electron automation that covers first-run completion and settings save/update flows.

**Step 3: Add full workflow E2E**

Run one end-to-end path that verifies launch, onboarding completion, scheduled or manual capture, mocked analysis, and summary output generation.

**Step 4: Verify the full suite**

```bash
npm test
npm run typecheck
npm run build
```

Expected: all commands pass, and the product can self-validate its primary workflow.

**Step 5: Commit**

```bash
git add tests/e2e package.json
git commit -m "test: add full product end-to-end validation"
```
