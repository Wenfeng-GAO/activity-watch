# Activity Watch Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a macOS Electron menubar app that captures screenshots every 10 minutes, analyzes them with a cloud multimodal model, stores structured activity locally, and writes a daily Markdown summary.

**Architecture:** The app runs most logic in the Electron main process and uses a thin React renderer for status and settings. Local state lives in SQLite and the filesystem, while a provider abstraction isolates the cloud model integration from capture, storage, and summary generation.

**Tech Stack:** Electron, electron-vite, TypeScript, React, better-sqlite3, zod, Vitest, Testing Library, OpenAI-compatible SDK

---

### Task 1: Scaffold the desktop app

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `electron.vite.config.ts`
- Create: `.gitignore`
- Create: `src/main/index.ts`
- Create: `src/preload/index.ts`
- Create: `src/renderer/index.html`
- Create: `src/renderer/main.tsx`
- Create: `src/renderer/App.tsx`
- Create: `tests/smoke/app-shell.test.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { buildAppShellConfig } from '../../src/main/index';

describe('app shell config', () => {
  it('exposes the tray-first app identity', () => {
    expect(buildAppShellConfig().appName).toBe('Activity Watch');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/smoke/app-shell.test.ts`
Expected: FAIL with module or export not found errors because the app scaffold does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function buildAppShellConfig() {
  return { appName: 'Activity Watch' };
}
```

Also add the minimal Electron, Vite, React, and Vitest scaffold so the test runner and app entrypoints resolve.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/smoke/app-shell.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add package.json tsconfig.json tsconfig.node.json electron.vite.config.ts .gitignore src tests
git commit -m "chore: scaffold activity watch desktop app"
```

### Task 2: Add local paths, logging, and settings bootstrap

**Files:**
- Create: `src/lib/utils/paths.ts`
- Create: `src/lib/utils/logger.ts`
- Create: `src/lib/domain/config.ts`
- Create: `src/main/settings.ts`
- Create: `tests/unit/config/settings.test.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { createDefaultSettings } from '../../../src/lib/domain/config';

describe('default settings', () => {
  it('uses approved defaults', () => {
    expect(createDefaultSettings().captureIntervalMinutes).toBe(10);
    expect(createDefaultSettings().screenshotRetentionDays).toBe(7);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/config/settings.test.ts`
Expected: FAIL because the settings module does not exist.

**Step 3: Write minimal implementation**

```ts
export function createDefaultSettings() {
  return {
    captureIntervalMinutes: 10,
    screenshotRetentionDays: 7,
    summaryGenerateTime: '21:30',
    excludedApps: [],
  };
}
```

Then add app-data path helpers and a simple file logger used by the main process.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/config/settings.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/utils src/lib/domain src/main/settings.ts tests/unit/config/settings.test.ts
git commit -m "feat: add settings defaults and local path bootstrap"
```

### Task 3: Create the SQLite schema and repositories

**Files:**
- Create: `src/lib/storage/db.ts`
- Create: `src/lib/storage/migrations.ts`
- Create: `src/lib/storage/samples-repo.ts`
- Create: `src/lib/storage/activities-repo.ts`
- Create: `src/lib/storage/summaries-repo.ts`
- Create: `tests/unit/storage/migrations.test.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { openDatabase } from '../../../src/lib/storage/db';

describe('database migrations', () => {
  it('creates the samples table', () => {
    const db = openDatabase(':memory:');
    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='samples'")
      .get() as { name: string } | undefined;
    expect(row?.name).toBe('samples');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/storage/migrations.test.ts`
Expected: FAIL because the database layer has not been implemented.

**Step 3: Write minimal implementation**

```ts
export function openDatabase(filename: string) {
  const db = new Database(filename);
  runMigrations(db);
  return db;
}
```

Create the four approved tables and minimal repository functions for insert, update, and daily lookup.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/storage/migrations.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/storage tests/unit/storage/migrations.test.ts
git commit -m "feat: add sqlite schema and repositories"
```

### Task 4: Implement tray lifecycle and scheduler state

**Files:**
- Create: `src/main/tray.ts`
- Create: `src/main/scheduler.ts`
- Create: `src/main/lifecycle.ts`
- Modify: `src/main/index.ts`
- Create: `tests/unit/main/scheduler.test.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { computeNextCaptureAt } from '../../../src/main/scheduler';

describe('scheduler', () => {
  it('schedules the next capture 10 minutes later', () => {
    const now = new Date('2026-03-12T09:00:00.000Z');
    expect(computeNextCaptureAt(now, 10).toISOString()).toBe('2026-03-12T09:10:00.000Z');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/scheduler.test.ts`
Expected: FAIL because scheduler functions are missing.

**Step 3: Write minimal implementation**

```ts
export function computeNextCaptureAt(now: Date, intervalMinutes: number) {
  return new Date(now.getTime() + intervalMinutes * 60_000);
}
```

Add the tray menu shell, in-memory scheduler state, and no-op handlers for manual capture and summary actions.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/scheduler.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/main tests/unit/main/scheduler.test.ts
git commit -m "feat: add tray lifecycle and scheduler state"
```

### Task 5: Implement capture pipeline with exclusions and pause support

**Files:**
- Create: `src/main/permissions.ts`
- Create: `src/main/context.ts`
- Create: `src/main/capture.ts`
- Modify: `src/main/scheduler.ts`
- Modify: `src/lib/storage/samples-repo.ts`
- Create: `tests/unit/main/capture.test.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { shouldSkipCapture } from '../../../src/main/capture';

describe('capture guard', () => {
  it('skips when the frontmost app is excluded', () => {
    expect(
      shouldSkipCapture({
        frontmostApp: '1Password',
        excludedApps: ['1Password'],
        pauseUntil: null,
        now: new Date('2026-03-12T09:00:00.000Z'),
      }),
    ).toEqual({ skip: true, reason: 'excluded-app' });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/capture.test.ts`
Expected: FAIL because the capture guard does not exist.

**Step 3: Write minimal implementation**

```ts
export function shouldSkipCapture(input: {
  frontmostApp: string;
  excludedApps: string[];
  pauseUntil: Date | null;
  now: Date;
}) {
  if (input.pauseUntil && input.now < input.pauseUntil) {
    return { skip: true, reason: 'paused' as const };
  }
  if (input.excludedApps.includes(input.frontmostApp)) {
    return { skip: true, reason: 'excluded-app' as const };
  }
  return { skip: false as const };
}
```

Then add the macOS capture command wrapper, best-effort context collection, and sample persistence for both captured and skipped events.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/capture.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/main src/lib/storage/samples-repo.ts tests/unit/main/capture.test.ts
git commit -m "feat: add screenshot capture pipeline"
```

### Task 6: Add cloud analysis provider and validated activity creation

**Files:**
- Create: `src/lib/analysis/schema.ts`
- Create: `src/lib/analysis/prompt.ts`
- Create: `src/lib/analysis/provider.ts`
- Create: `src/lib/analysis/normalize.ts`
- Create: `src/main/analysis-queue.ts`
- Modify: `src/lib/storage/activities-repo.ts`
- Modify: `src/lib/storage/samples-repo.ts`
- Create: `tests/unit/analysis/schema.test.ts`
- Create: `tests/unit/analysis/normalize.test.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { analysisResultSchema } from '../../../src/lib/analysis/schema';

describe('analysis schema', () => {
  it('accepts a valid multimodal response', () => {
    const result = analysisResultSchema.parse({
      primary_activity: 'coding',
      category: 'coding',
      secondary_activity: 'Editing scheduler code',
      subject: 'activity-watch',
      summary: 'Working on scheduling logic',
      confidence: 0.8,
      evidence: ['VS Code is visible'],
    });
    expect(result.category).toBe('coding');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/analysis/schema.test.ts`
Expected: FAIL because the schema does not exist.

**Step 3: Write minimal implementation**

```ts
export const analysisResultSchema = z.object({
  primary_activity: z.string(),
  category: z.enum([
    'coding',
    'reading',
    'writing',
    'meeting',
    'chat',
    'review',
    'ops',
    'planning',
    'browsing',
    'unknown',
  ]),
  secondary_activity: z.string(),
  subject: z.string(),
  summary: z.string(),
  confidence: z.number().min(0).max(1),
  evidence: z.array(z.string()),
});
```

Then add the provider abstraction, prompt builder, response normalization, analysis queue, retry handling, and activity persistence.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/analysis/schema.test.ts tests/unit/analysis/normalize.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/analysis src/main/analysis-queue.ts src/lib/storage tests/unit/analysis
git commit -m "feat: add multimodal analysis pipeline"
```

### Task 7: Build the daily aggregation and Markdown summary pipeline

**Files:**
- Create: `src/lib/summary/aggregate.ts`
- Create: `src/lib/summary/markdown.ts`
- Create: `src/main/summary-job.ts`
- Modify: `src/lib/storage/summaries-repo.ts`
- Create: `tests/unit/summary/aggregate.test.ts`
- Create: `tests/unit/summary/markdown.test.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { aggregateDailyActivities } from '../../../src/lib/summary/aggregate';

describe('daily aggregation', () => {
  it('merges consecutive records with the same category and subject', () => {
    const result = aggregateDailyActivities([
      { capturedAt: '2026-03-12T09:00:00.000Z', category: 'coding', subject: 'activity-watch', confidence: 0.9 },
      { capturedAt: '2026-03-12T09:10:00.000Z', category: 'coding', subject: 'activity-watch', confidence: 0.92 },
    ]);
    expect(result.timeline).toHaveLength(1);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/summary/aggregate.test.ts`
Expected: FAIL because aggregation does not exist.

**Step 3: Write minimal implementation**

```ts
export function aggregateDailyActivities(items: Array<{ capturedAt: string; category: string; subject: string; confidence: number }>) {
  return {
    timeline: items.length ? [items] : [],
    totals: {},
  };
}
```

Then implement:
- low-confidence filtering
- consecutive segment merging
- category duration totals
- Markdown rendering
- summary row persistence
- manual and scheduled summary generation

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/summary/aggregate.test.ts tests/unit/summary/markdown.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/summary src/main/summary-job.ts src/lib/storage/summaries-repo.ts tests/unit/summary
git commit -m "feat: add daily markdown summary pipeline"
```

### Task 8: Add the renderer UI and preload bridge

**Files:**
- Modify: `src/preload/index.ts`
- Modify: `src/renderer/App.tsx`
- Create: `src/renderer/pages/StatusPage.tsx`
- Create: `src/renderer/pages/SettingsPage.tsx`
- Create: `src/renderer/components/TimelineList.tsx`
- Create: `tests/renderer/status-page.test.tsx`

**Step 1: Write the failing test**

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusPage } from '../../src/renderer/pages/StatusPage';

describe('StatusPage', () => {
  it('shows today sample counters', () => {
    render(<StatusPage status={{ state: 'running', sampleCount: 3, analyzedCount: 2 }} />);
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/renderer/status-page.test.tsx`
Expected: FAIL because the renderer components and test setup are incomplete.

**Step 3: Write minimal implementation**

```tsx
export function StatusPage({ status }: { status: { state: string; sampleCount: number; analyzedCount: number } }) {
  return (
    <section>
      <h1>{status.state}</h1>
      <p>{status.sampleCount}</p>
      <p>{status.analyzedCount}</p>
    </section>
  );
}
```

Then add preload APIs for current status, recent timeline, settings load/save, and manual actions.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/renderer/status-page.test.tsx`
Expected: PASS

**Step 5: Commit**

```bash
git add src/preload src/renderer tests/renderer/status-page.test.tsx
git commit -m "feat: add status and settings renderer"
```

### Task 9: Harden operations with cleanup, notifications, and launch settings

**Files:**
- Modify: `src/main/scheduler.ts`
- Modify: `src/main/settings.ts`
- Create: `src/main/notifications.ts`
- Create: `src/main/cleanup.ts`
- Create: `tests/unit/main/cleanup.test.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { shouldDeleteScreenshot } from '../../../src/main/cleanup';

describe('cleanup policy', () => {
  it('deletes screenshots older than the retention window', () => {
    const now = new Date('2026-03-12T12:00:00.000Z');
    const capturedAt = new Date('2026-03-04T11:59:59.000Z');
    expect(shouldDeleteScreenshot(capturedAt, now, 7)).toBe(true);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/cleanup.test.ts`
Expected: FAIL because cleanup rules do not exist.

**Step 3: Write minimal implementation**

```ts
export function shouldDeleteScreenshot(capturedAt: Date, now: Date, retentionDays: number) {
  return now.getTime() - capturedAt.getTime() > retentionDays * 24 * 60 * 60 * 1000;
}
```

Then implement screenshot cleanup, notification hooks, and launch-at-login wiring.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/cleanup.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/main tests/unit/main/cleanup.test.ts
git commit -m "feat: add cleanup and operational settings"
```

### Task 10: Verify the full app workflow and document local usage

**Files:**
- Create: `README.md`
- Modify: `package.json`
- Create: `tests/integration/daily-workflow.test.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';

describe('daily workflow', () => {
  it('creates a sample, an activity, and a markdown summary through the local pipeline', async () => {
    expect(false).toBe(true);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/integration/daily-workflow.test.ts`
Expected: FAIL because the integration workflow is not yet assembled.

**Step 3: Write minimal implementation**

Replace the placeholder test with a real end-to-end local integration test that:
- creates a temp database
- inserts a sample
- runs aggregation
- writes a summary file
- verifies the expected artifacts exist

Also document local setup, permissions, and development commands in `README.md`.

**Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS

Run: `npm run lint`
Expected: PASS

**Step 5: Commit**

```bash
git add README.md package.json tests/integration/daily-workflow.test.ts
git commit -m "docs: verify workflow and document local usage"
```

## Execution Notes

- Follow `@test-driven-development` before each implementation task.
- Use `@verification-before-completion` before claiming a task is done.
- Prefer one task per commit, matching the commit messages above.
- Keep packaging and notarization out of the first implementation pass unless they become required to validate launch-at-login.
