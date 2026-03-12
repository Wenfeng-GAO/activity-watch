# US-021 Tray Menu Model Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a pure tray menu model that represents status items, action items, pause options, and quit without depending on Electron runtime objects.

**Architecture:** Keep the tray menu as a typed data model in `src/main/tray.ts`. Expose one factory for the menu tree plus placeholder handlers that default to no-op functions, so later tray wiring can map this model into Electron menu items without changing business shape.

**Tech Stack:** TypeScript, Vitest

---

### Task 1: Define the failing tray menu contract

**Files:**
- Create: `tests/unit/main/tray.test.ts`
- Create: `src/main/tray.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';

import { createTrayMenuModel } from '../../../src/main/tray';

describe('tray menu model', () => {
  it('builds status, actions, pause options, and quit entries with safe default handlers', () => {
    const menu = createTrayMenuModel({
      stateLabel: 'Running',
      nextCaptureLabel: 'Next capture at 09:10',
      todaySampleCount: 3,
      todayAnalyzedCount: 2,
    });

    expect(menu[0]).toMatchObject({ kind: 'label', id: 'status.state' });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/tray.test.ts`
Expected: FAIL because `src/main/tray.ts` does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function createTrayMenuModel() {
  return [];
}
```

Then expand the model until it captures the story contract and default handlers execute safely.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/tray.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-021-tray-menu-model.md src/main/tray.ts tests/unit/main/tray.test.ts
git commit -m "feat: add tray menu model"
```
