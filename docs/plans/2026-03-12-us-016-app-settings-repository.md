# App Settings Repository Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a small SQLite-backed repository that reads and upserts typed app settings through the existing serialization helpers.

**Architecture:** Keep persistence logic under `src/lib/storage` so future Electron main-process modules can share one database-facing API. Reuse the existing `AppSettings` serialization contract, with repository methods translating between rows in `app_settings` and the typed settings object while defaulting missing keys through `deserializeAppSettings`.

**Tech Stack:** TypeScript, better-sqlite3, Vitest

---

### Task 1: Add repository red-green coverage

**Files:**
- Create: `src/lib/storage/app-settings-repository.ts`
- Create: `tests/unit/storage/app-settings-repository.test.ts`
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Write the failing test**

```ts
it('returns defaults when no settings are stored', () => {
  const db = openDatabase(':memory:');
  const repository = createAppSettingsRepository(db);

  expect(repository.get()).toEqual(createDefaultSettings());
});
```

```ts
it('upserts typed settings and reads them back', () => {
  const db = openDatabase(':memory:');
  const repository = createAppSettingsRepository(db);

  repository.set({
    captureIntervalMinutes: 5,
    screenshotRetentionDays: 30,
    summaryGenerateTime: '08:45',
    excludedApps: ['Slack', 'Calendar'],
  });

  expect(repository.get()).toEqual({
    captureIntervalMinutes: 5,
    screenshotRetentionDays: 30,
    summaryGenerateTime: '08:45',
    excludedApps: ['Slack', 'Calendar'],
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/storage/app-settings-repository.test.ts`
Expected: FAIL because `createAppSettingsRepository()` does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function createAppSettingsRepository(db: AppDatabase) {
  return {
    get() { /* read rows, deserialize */ },
    set(settings) { /* serialize, upsert rows */ },
  };
}
```

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/storage/app-settings-repository.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-016-app-settings-repository.md tests/unit/storage/app-settings-repository.test.ts src/lib/storage/app-settings-repository.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add app settings repository"
```
