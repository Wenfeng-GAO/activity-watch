# US-037 Markdown Summary Sections Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a pure Markdown renderer that formats one day's aggregated activity data into stable summary sections.

**Architecture:** Keep the renderer in `src/lib/summary/markdown.ts` as a pure function over already-aggregated data. Reuse `DailyAggregationResult` from `aggregate.ts`, derive follow-up items from timeline segments, and keep formatting deterministic so future file-writing and summary-job stories can depend on stable Markdown output.

**Tech Stack:** TypeScript, Vitest

---

### Task 1: Add Markdown section rendering coverage

**Files:**
- Create: `src/lib/summary/markdown.ts`
- Create: `tests/unit/summary/markdown.test.ts`
- Modify: `docs/plans/2026-03-12-us-037-markdown-summary-sections.md`

**Step 1: Write the failing test**

Add a Vitest case that renders a daily summary and asserts the Markdown includes:
- the overview heading and target day
- timeline entries with category, subject, and time range
- category totals expressed in minutes
- a follow-up section populated from timeline data

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/summary/markdown.test.ts`
Expected: FAIL because `src/lib/summary/markdown.ts` does not exist yet.

**Step 3: Write minimal implementation**

Create `renderDailySummaryMarkdown()` to:
- accept a `day` string and aggregated summary data
- render fixed headings for overview, timeline, category totals, and follow-up
- format timeline ranges from segment start/end timestamps
- format totals in descending duration order
- derive follow-up bullets from unique category/subject pairs

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/summary/markdown.test.ts`
Expected: PASS

**Step 5: Run project verification**

Run:
- `npm test`
- `npm run typecheck`

Expected: PASS

**Step 6: Commit**

```bash
git add docs/plans/2026-03-12-us-037-markdown-summary-sections.md src/lib/summary/markdown.ts tests/unit/summary/markdown.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: render markdown summary sections"
```
