# Daily Workflow Integration Test Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add one local integration test that exercises the sample-to-activity-to-summary workflow against temporary on-disk storage.

**Architecture:** Reuse the existing main-process orchestration helpers instead of building a new wrapper. The test should create a temp workspace, open a SQLite file inside it, drive capture persistence plus analysis and summary jobs with injected dependencies, then assert both database rows and summary markdown output.

**Tech Stack:** TypeScript, Vitest, better-sqlite3, Node `fs/promises`

---

### Task 1: Lock the end-to-end local workflow contract

**Files:**
- Create: `tests/integration/daily-workflow.test.ts`
- Reference: `src/main/capture.ts`
- Reference: `src/main/analysis-queue.ts`
- Reference: `src/main/summary-job.ts`

**Step 1: Write the failing test**

Add a placeholder Vitest case under `tests/integration/daily-workflow.test.ts` that fails immediately for the end-to-end workflow.

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/integration/daily-workflow.test.ts`
Expected: FAIL because the placeholder assertion is red.

**Step 3: Write minimal implementation**

Replace the placeholder with one integration test that:
- creates a temp workspace with a SQLite file path and summaries directory
- persists one captured sample through `persistCaptureResult()`
- runs `processPendingAnalyses()` with an injected provider stub
- runs `generateDailySummary()` with the real file writer
- asserts the sample row, activity row, summary row, and Markdown file contents

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/integration/daily-workflow.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add tests/integration/daily-workflow.test.ts docs/plans/2026-03-12-us-050-daily-workflow-integration.md
git commit -m "test: add daily workflow integration coverage"
```
