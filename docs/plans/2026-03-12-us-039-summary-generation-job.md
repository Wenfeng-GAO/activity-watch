# US-039 Summary Generation Job Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Orchestrate one day's activity query, aggregation, Markdown rendering, file output, and `daily_summaries` status persistence in a single summary job.

**Architecture:** Add `src/main/summary-job.ts` as a small async coordinator that reuses the existing activities repository, pure summary helpers, and daily summaries repository. The job should create a per-day summary row when needed, reuse the same row on reruns, and always write success or failure state back to SQLite so later tray and preload actions can trigger manual regeneration without reconstructing status elsewhere.

**Tech Stack:** TypeScript, Vitest, SQLite repository adapters, Node-side async file writing

---

### Task 1: Add summary-job coverage

**Files:**
- Create: `docs/plans/2026-03-12-us-039-summary-generation-job.md`
- Create: `src/main/summary-job.ts`
- Create: `tests/unit/main/summary-job.test.ts`

**Step 1: Write the failing test**

Add focused Vitest coverage that:
- creates in-memory sample and activity records for one day
- runs the summary job and asserts it writes Markdown and creates a success `daily_summaries` row
- reruns the same day and asserts the existing row is updated in place instead of duplicated
- simulates a file-write failure and asserts the row is marked `failed` before the error is rethrown

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/summary-job.test.ts`
Expected: FAIL because `src/main/summary-job.ts` does not exist yet.

**Step 3: Write minimal implementation**

Create `generateDailySummary()` to:
- accept `day`, repositories, `summariesDir`, and injectable clock / file-writer dependencies
- load that day's activities and aggregate them with existing pure helpers
- render Markdown and write `${summariesDir}/${day}.md`
- create a pending summary row when missing, then update the row to `success` or `failed`
- preserve the existing row `id` on reruns so one day keeps one durable summary record

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/summary-job.test.ts`
Expected: PASS

**Step 5: Run project verification**

Run:
- `npm test`
- `npm run typecheck`

Expected: PASS

**Step 6: Commit**

```bash
git add docs/plans/2026-03-12-us-039-summary-generation-job.md src/main/summary-job.ts tests/unit/main/summary-job.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add summary generation job"
```
