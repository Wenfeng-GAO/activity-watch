# US-009 Tray Refresh Helper Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a dedicated helper that rebuilds tray menu content from runtime-driven inputs and can be called repeatedly without creating a new Electron `Tray` instance.

**Architecture:** Keep refresh logic in a pure-ish main-process helper that accepts the existing native tray participant plus injected menu-builder dependencies. The helper should own menu model creation, Electron template mapping, native menu creation, and `tray.setContextMenu()` so later runtime-state stories can update tray content without duplicating Electron wiring.

**Tech Stack:** TypeScript, Vitest, Electron type-only imports

---

### Task 1: Lock the tray refresh contract with a failing test

**Files:**
- Create: `tests/unit/main/tray-refresh.test.ts`
- Create: `src/main/tray-refresh.ts`

**Step 1: Write the failing test**

```ts
import { describe, expect, it, vi } from 'vitest';

import { createTrayRefreshHelper } from '../../../src/main/tray-refresh.js';

describe('tray refresh helper', () => {
  it('rebuilds menu content on the existing tray instance', () => {
    const tray = { setContextMenu: vi.fn() };
    const refresh = createTrayRefreshHelper(/* ... */);

    refresh(/* first state */);
    refresh(/* second state */);

    expect(tray.setContextMenu).toHaveBeenCalledTimes(2);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/tray-refresh.test.ts`
Expected: FAIL because `src/main/tray-refresh.ts` does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function createTrayRefreshHelper() {
  return () => {};
}
```

Then expand it until the helper builds a menu model, maps it to an Electron template, builds a native menu, and applies it to the existing tray.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/tray-refresh.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-009-tray-refresh-helper.md src/main/tray-refresh.ts tests/unit/main/tray-refresh.test.ts
git commit -m "feat: add tray refresh helper"
```
