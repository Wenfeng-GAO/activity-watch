# Activities Repository Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a typed SQLite repository that creates `activities` rows and loads one day's activity records for later summary generation.

**Architecture:** Follow the existing storage repository pattern: keep a typed API at the boundary, map snake_case SQLite rows to camelCase domain records, and join `activities` to `samples` when resolving a day's records from `samples.captured_at`. Keep the repository synchronous and minimal, with serialization for JSON fields handled inside the repository.

**Tech Stack:** TypeScript, Vitest, better-sqlite3, SQLite migrations already present in `src/lib/storage/migrations.ts`

---

### Task 1: Lock repository behavior with tests

**Files:**
- Create: `tests/unit/storage/activities-repository.test.ts`
- Test: `tests/unit/storage/activities-repository.test.ts`

**Step 1: Write the failing test**

```ts
it('creates activity rows and loads one day of activities', () => {
  const repository = createActivitiesRepository(db);
  repository.create({ ... });
  expect(repository.listByDay('2026-03-12')).toEqual([ ... ]);
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/storage/activities-repository.test.ts`
Expected: FAIL because `src/lib/storage/activities-repository.ts` does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function createActivitiesRepository(db: AppDatabase): ActivitiesRepository {
  return {
    create(input) {
      insertStatement.run(...);
    },
    listByDay(day) {
      return selectByDayStatement.all(day).map(mapRowToRecord);
    },
  };
}
```

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/storage/activities-repository.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-018-activities-repository.md src/lib/storage/activities-repository.ts tests/unit/storage/activities-repository.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add activities repository"
```
