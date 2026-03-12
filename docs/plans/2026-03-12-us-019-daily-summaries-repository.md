# Daily Summaries Repository Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a typed SQLite repository for `daily_summaries` rows so later summary jobs can create a pending record and update it with success or failure details.

**Architecture:** Follow the existing storage repository pattern: keep a synchronous typed API, map snake_case SQLite rows to camelCase domain records, and expose only the helpers this story needs. `create()` should insert one row with sensible timestamp defaults, and `update()` should support partial updates where `undefined` means "leave unchanged" and `null` can explicitly clear nullable fields.

**Tech Stack:** TypeScript, Vitest, better-sqlite3, SQLite migrations already present in `src/lib/storage/migrations.ts`

---

### Task 1: Lock repository behavior with tests

**Files:**
- Create: `src/lib/storage/daily-summaries-repository.ts`
- Create: `tests/unit/storage/daily-summaries-repository.test.ts`
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Write the failing test**

```ts
it('creates and updates a daily summary row', () => {
  const repository = createDailySummariesRepository(db);

  repository.create({ ... });
  repository.update('summary-1', { ... });

  expect(repository.getByDay('2026-03-12')).toEqual({ ... });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/storage/daily-summaries-repository.test.ts`
Expected: FAIL because `src/lib/storage/daily-summaries-repository.ts` does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function createDailySummariesRepository(
  db: AppDatabase,
): DailySummariesRepository {
  return {
    create(input) {
      insertStatement.run(...);
    },
    update(id, changes) {
      db.prepare(`UPDATE daily_summaries SET ... WHERE id = ?`).run(...);
    },
    getByDay(day) {
      return row ? mapRowToRecord(row) : null;
    },
  };
}
```

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/storage/daily-summaries-repository.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-019-daily-summaries-repository.md src/lib/storage/daily-summaries-repository.ts tests/unit/storage/daily-summaries-repository.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add daily summaries repository"
```
