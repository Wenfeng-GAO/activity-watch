# US-015 Daily Summaries Migration Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add the `daily_summaries` SQLite migration and lock its schema with the existing database bootstrap test.

**Architecture:** Extend the additive migration list in `src/lib/storage/migrations.ts` with one new migration ID and verify the resulting schema through `openDatabase(':memory:')` in the storage regression suite. Keep the change isolated to migration metadata plus one focused test expansion.

**Tech Stack:** TypeScript, Vitest, better-sqlite3, SQLite migrations

---

### Task 1: Add the failing schema assertion

**Files:**
- Modify: `tests/unit/storage/db.test.ts`
- Modify: `src/lib/storage/migrations.ts`

**Step 1: Write the failing test**

Add a Vitest case that opens an in-memory database and asserts:
- the `daily_summaries` table exists
- `PRAGMA table_info(daily_summaries)` includes the required columns
- the reopen migration journal includes `0004_daily_summaries`

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/storage/db.test.ts`
Expected: FAIL because `daily_summaries` and `0004_daily_summaries` do not exist yet.

**Step 3: Write minimal implementation**

Append a new migration object in `src/lib/storage/migrations.ts` creating `daily_summaries` with the approved v1 fields.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/storage/db.test.ts`
Expected: PASS

### Task 2: Verify the project still passes

**Files:**
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Run focused project checks**

Run:
- `npm test`
- `npm run typecheck`

Expected: PASS

**Step 2: Record Ralph bookkeeping**

Mark `US-015` as passed in `scripts/ralph/prd.json` and append the story progress entry to `scripts/ralph/progress.txt`.

**Step 3: Commit**

```bash
git add docs/plans/2026-03-12-us-015-daily-summaries-migration.md \
  src/lib/storage/migrations.ts \
  tests/unit/storage/db.test.ts \
  scripts/ralph/prd.json \
  scripts/ralph/progress.txt
git commit -m "feat: add daily summaries table migration"
```
