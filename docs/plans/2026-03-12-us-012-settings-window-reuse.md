# US-012 Settings Window Reuse Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Reuse and focus the existing settings window instead of creating duplicate BrowserWindow instances when the user opens settings multiple times.

**Architecture:** Keep bare BrowserWindow construction in `src/main/settings-window.ts` as-is, and layer a small reuse controller on top that caches one settings window, reveals it on repeated opens, and clears the cache when the window closes. This preserves the existing testable factory boundary while making reuse/focus logic independently testable in Vitest.

**Tech Stack:** TypeScript, Vitest, Electron type-only imports

---

### Task 1: Lock reuse behavior with failing tests

**Files:**
- Modify: `tests/unit/main/settings-window.test.ts`
- Modify: `src/main/settings-window.ts`
- Modify: `src/main/index.ts`

**Step 1: Write the failing tests**

```ts
it('reuses and focuses the existing settings window on repeated opens', async () => {
  const opener = createReusableSettingsWindowController({ factory });

  const firstWindow = await opener.openWindow();
  const secondWindow = await opener.openWindow();

  expect(factory.createWindow).toHaveBeenCalledTimes(1);
  expect(secondWindow).toBe(firstWindow);
  expect(firstWindow.show).toHaveBeenCalledTimes(2);
  expect(firstWindow.focus).toHaveBeenCalledTimes(2);
});

it('creates a fresh settings window after the previous one closes', async () => {
  const firstWindow = await opener.openWindow();
  emitClosed(firstWindow);

  const secondWindow = await opener.openWindow();

  expect(factory.createWindow).toHaveBeenCalledTimes(2);
  expect(secondWindow).not.toBe(firstWindow);
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/settings-window.test.ts`
Expected: FAIL because the reuse controller export does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function createReusableSettingsWindowController({ factory }) {
  let currentWindow;

  return {
    async openWindow() {
      if (currentWindow && !currentWindow.isDestroyed()) {
        currentWindow.show();
        currentWindow.focus();
        return currentWindow;
      }

      currentWindow = await factory.createWindow();
      currentWindow.on('closed', () => {
        currentWindow = undefined;
      });
      currentWindow.show();
      currentWindow.focus();
      return currentWindow;
    },
  };
}
```

Then adjust the window contract types so the reuse controller can type-check around `show`, `focus`, `isDestroyed`, and `on('closed')`.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/settings-window.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-012-settings-window-reuse.md src/main/settings-window.ts src/main/index.ts tests/unit/main/settings-window.test.ts
git commit -m "feat: reuse settings window"
```
