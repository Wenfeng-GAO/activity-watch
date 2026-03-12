# US-038 Summary File Output Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Write one Markdown summary file per day under the summaries directory and return the saved file path.

**Architecture:** Add a small Node-side helper under `src/lib/summary/` that receives the target summaries directory, day, and rendered Markdown, ensures the destination directory exists, writes `YYYY-MM-DD.md`, and returns the absolute path. Keep filesystem access injectable so tests can stay isolated and future `summary-job` orchestration can reuse the helper without owning path or write details.

**Tech Stack:** TypeScript, Node `fs/promises`, Vitest

---

### Task 1: Add file-output coverage

**Files:**
- Create: `src/lib/summary/file.ts`
- Create: `tests/unit/summary/file.test.ts`
- Modify: `docs/plans/2026-03-12-us-038-summary-file-output.md`

**Step 1: Write the failing test**

Add focused Vitest cases that:
- write a Markdown string into a temp `summaries` directory and assert the helper returns `<summariesDir>/<day>.md`
- read the file back and verify the contents match exactly
- write the same day twice and verify the second call overwrites the file content

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/summary/file.test.ts`
Expected: FAIL because `src/lib/summary/file.ts` does not exist yet.

**Step 3: Write minimal implementation**

Create `writeDailySummaryFile()` to:
- accept `summariesDir`, `day`, and `markdown`
- create the summaries directory recursively
- write UTF-8 content to `${summariesDir}/${day}.md`
- return the written file path

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/summary/file.test.ts`
Expected: PASS

**Step 5: Run project verification**

Run:
- `npm test`
- `npm run typecheck`

Expected: PASS

**Step 6: Commit**

```bash
git add docs/plans/2026-03-12-us-038-summary-file-output.md src/lib/summary/file.ts tests/unit/summary/file.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add summary file writer"
```
