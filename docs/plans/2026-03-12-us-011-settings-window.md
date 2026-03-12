# US-011 Settings Window Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a dedicated settings `BrowserWindow` factory that creates a secure Electron window and resolves the renderer entry for the settings surface in both dev and packaged modes.

**Architecture:** Keep the Electron boundary in a dedicated `src/main/settings-window.ts` adapter that depends on an injected `createBrowserWindow` factory plus a renderer target descriptor. The factory should only create and load a fresh settings window; later stories can layer reuse/focus behavior on top without changing bare window creation rules.

**Tech Stack:** TypeScript, Vitest, Electron type-only imports

---

### Task 1: Lock the settings window contract with failing tests

**Files:**
- Create: `tests/unit/main/settings-window.test.ts`
- Create: `src/main/settings-window.ts`
- Modify: `src/main/index.ts`

**Step 1: Write the failing tests**

```ts
it('creates a secure BrowserWindow and loads the settings dev URL', async () => {
  const factory = createSettingsWindowFactory(/* ... */);

  await factory.createWindow();

  expect(createBrowserWindow).toHaveBeenCalledWith(
    expect.objectContaining({
      webPreferences: expect.objectContaining({
        preload: '/tmp/preload.js',
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
      }),
    }),
  );
});

it('loads the packaged renderer entry for the settings surface', async () => {
  await factory.createWindow();

  expect(window.loadFile).toHaveBeenCalledWith(
    '/dist/renderer/index.html',
    { hash: '/settings' },
  );
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/settings-window.test.ts`
Expected: FAIL because `src/main/settings-window.ts` does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function createSettingsWindowFactory() {
  return {
    async createWindow() {
      // create BrowserWindow and load renderer target
    },
  };
}
```

Then expand it until it applies the secure `webPreferences`, derives the settings window title, and supports both dev-server URLs and packaged renderer HTML paths.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/settings-window.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-011-settings-window.md src/main/settings-window.ts src/main/index.ts tests/unit/main/settings-window.test.ts
git commit -m "feat: add settings window factory"
```
