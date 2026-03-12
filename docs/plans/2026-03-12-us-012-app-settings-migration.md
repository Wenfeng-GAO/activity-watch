# US-012 App Settings Migration Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add the SQLite migration that creates the `app_settings` table and lock it with a migration-level test.

**Architecture:** Extend the existing journaled migration list in `src/lib/storage/migrations.ts` with one additive migration. Verify behavior through the database bootstrap entrypoint so the test covers both migration execution and persisted schema shape.

**Tech Stack:** TypeScript, Vitest, better-sqlite3

---

### Task 1: Add the app settings migration

**Files:**
- Modify: `src/lib/storage/migrations.ts`
- Modify: `tests/unit/storage/db.test.ts`
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Write the failing test**

```ts
it('creates the app_settings table', () => {
  const db = openDatabase(':memory:');

  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='app_settings'")
    .get() as { name: string } | undefined;

  expect(row?.name).toBe('app_settings');

  db.close();
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/storage/db.test.ts`
Expected: FAIL because `app_settings` has not been added to the migration list yet.

**Step 3: Write minimal implementation**

```ts
const MIGRATIONS: readonly Migration[] = [
  {
    id: '0000_bootstrap',
    statements: [],
  },
  {
    id: '0001_app_settings',
    statements: [
      `
        CREATE TABLE app_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `,
    ],
  },
];
```

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/storage/db.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/storage/migrations.ts tests/unit/storage/db.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt docs/plans/2026-03-12-us-012-app-settings-migration.md
git commit -m "feat: add app settings migration"
```
