# Summary Writer Service Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Extract daily summary generation into one reusable summary writer service that loads activities, aggregates them, renders markdown, writes the file, and records success or failure in `daily_summaries`.

**Architecture:** Keep the existing daily summary flow behavior, but move the orchestration behind a dedicated service factory in `src/main/summary-writer.ts`. Let the service own repository reads, aggregation, markdown rendering, file output, summary-row lifecycle, and optional notifications so later scheduler and tray actions can call one shared contract. Preserve a thin compatibility wrapper in `summary-job.ts` only if needed to avoid touching unrelated call sites in this story.

**Tech Stack:** TypeScript, Vitest, better-sqlite3, Node `fs/promises`

---

### Task 1: Lock the shared summary writer contract with tests

**Files:**
- Create: `tests/unit/main/summary-writer.test.ts`
- Modify: `tests/integration/daily-workflow.test.ts`
- Reference: `src/main/summary-job.ts`
- Reference: `src/lib/summary/aggregate.ts`
- Reference: `src/lib/summary/markdown.ts`
- Reference: `src/lib/summary/file.ts`

**Step 1: Write the failing test**

Add `tests/unit/main/summary-writer.test.ts` that expects a `createActivityWatchSummaryWriterService()` factory returning a `writeDailySummary()` method which:
- loads one day of activities from the repository
- writes a success row into `daily_summaries`
- reuses an existing summary row for the same day
- marks the row failed when file output throws
- keeps notification failures non-fatal

Update `tests/integration/daily-workflow.test.ts` to call the shared summary writer service instead of the old direct job helper so the integration path matches the new public contract.

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/main/summary-writer.test.ts tests/integration/daily-workflow.test.ts`
Expected: FAIL because the new summary writer service module or exported contract does not exist yet.

**Step 3: Write minimal implementation**

Add `src/main/summary-writer.ts`, export the typed service contract from `src/main/index.ts`, and keep `summary-job.ts` as a thin adapter over the service only if existing imports need to stay stable for this story.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/main/summary-writer.test.ts tests/integration/daily-workflow.test.ts`
Expected: PASS

### Task 2: Run story-level and branch-level verification

**Files:**
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Run focused regression checks**

Run: `npx vitest run tests/unit/main/summary-writer.test.ts tests/unit/main/summary-job.test.ts tests/integration/daily-workflow.test.ts tests/unit/summary/aggregate.test.ts tests/unit/summary/markdown.test.ts tests/unit/summary/file.test.ts`
Expected: PASS

**Step 2: Run typecheck**

Run: `npm run typecheck`
Expected: PASS

**Step 3: Run tracked branch-level test suite**

Run: `npx vitest run $(git ls-files -- 'tests/**/*.test.ts' 'tests/*.test.ts')`
Expected: PASS

**Step 4: Update Ralph tracking files**

Mark `US-067` as passed in `scripts/ralph/prd.json` and append the implementation log entry to `scripts/ralph/progress.txt`.

**Step 5: Commit**

```bash
git add docs/plans/2026-03-13-us-067-summary-writer-service.md src/main/summary-writer.ts src/main/summary-job.ts src/main/index.ts tests/unit/main/summary-writer.test.ts tests/unit/main/summary-job.test.ts tests/integration/daily-workflow.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add summary writer service"
```
