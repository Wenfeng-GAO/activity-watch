# US-036 Daily Category Totals Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Extend daily summary aggregation so it returns per-category duration totals computed from raw activity records.

**Architecture:** Keep the change inside the existing pure `aggregateDailyActivities()` helper. Continue building the display timeline from sorted activity records, and compute category totals from record counts so merged segments only affect presentation, not duration accounting.

**Tech Stack:** TypeScript, Vitest

---

### Task 1: Add category total coverage to daily aggregation

**Files:**
- Modify: `docs/plans/2026-03-12-us-036-daily-category-totals.md`
- Modify: `src/lib/summary/aggregate.ts`
- Modify: `tests/unit/summary/aggregate.test.ts`

**Step 1: Write the failing test**

Add a Vitest case that passes several daily activity records into `aggregateDailyActivities()` and asserts:
- merged timeline segments still work
- `totals` returns 10 minutes per activity record
- repeated categories across multiple segments accumulate correctly

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/summary/aggregate.test.ts`
Expected: FAIL because `aggregateDailyActivities()` does not yet return the category totals contract.

**Step 3: Write minimal implementation**

Update `aggregateDailyActivities()` to:
- keep the existing timeline merge behavior
- add a `totals` map keyed by `ActivityCategory`
- increment totals by 10 for each raw activity record before or during timeline aggregation

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/summary/aggregate.test.ts`
Expected: PASS

**Step 5: Run project verification**

Run:
- `npm test`
- `npm run typecheck`

Expected: PASS

**Step 6: Commit**

```bash
git add docs/plans/2026-03-12-us-036-daily-category-totals.md src/lib/summary/aggregate.ts tests/unit/summary/aggregate.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add summary category totals"
```
