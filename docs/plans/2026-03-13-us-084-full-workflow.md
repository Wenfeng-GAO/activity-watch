# US-084 Full Workflow E2E Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add one end-to-end integration test that proves the primary Activity Watch workflow can run from a user-triggered capture through mocked analysis into generated daily summary output.

**Architecture:** Reuse the existing plain-Vitest end-to-end pattern instead of introducing browser automation. Compose real SQLite repositories, real manual-capture and summary services, and the deterministic fixture provider into a focused integration harness so the test exercises production contracts without external APIs.

**Tech Stack:** TypeScript, Vitest, better-sqlite3, Electron main/preload contracts, fixture-backed provider stubs.

---

### Task 1: Add the failing full workflow test

**Files:**
- Create: `tests/integration/full-workflow.test.ts`
- Create: `tests/integration/helpers/full-workflow-harness.ts`

**Step 1: Write the failing test**

Add a new integration test that:
- seeds deterministic fixture settings and provider responses
- triggers one user-facing capture entry point
- runs mocked analysis completion against the captured screenshot
- generates the daily summary
- asserts persisted sample/activity/summary state plus markdown file output

**Step 2: Run the test to verify it fails**

Run:

```bash
npx vitest run tests/integration/full-workflow.test.ts
```

Expected: FAIL because the new harness or test support does not exist yet.

### Task 2: Implement the minimal harness

**Files:**
- Create: `tests/integration/helpers/full-workflow-harness.ts`
- Modify: `tests/integration/full-workflow.test.ts`

**Step 1: Add the minimal harness**

Build a dedicated integration harness that:
- creates a temp workspace and SQLite database
- loads and seeds the existing e2e fixture format
- wires the real manual capture action, analysis queue, and summary writer
- exposes one high-level helper that runs capture -> analysis -> summary

**Step 2: Re-run the focused test**

Run:

```bash
npx vitest run tests/integration/full-workflow.test.ts
```

Expected: PASS

### Task 3: Verify the story and record progress

**Files:**
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Run story checks**

Run:

```bash
npx vitest run tests/integration/full-workflow.test.ts tests/unit/main/e2e-fixture.test.ts tests/integration/analysis-pipeline.test.ts tests/integration/summary-workflow.test.ts
npm run typecheck
npm test
```

Expected: all commands pass on `main`.

**Step 2: Commit**

```bash
git add docs/plans/2026-03-13-us-084-full-workflow.md tests/integration/full-workflow.test.ts tests/integration/helpers/full-workflow-harness.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "test: add full workflow integration coverage"
```
