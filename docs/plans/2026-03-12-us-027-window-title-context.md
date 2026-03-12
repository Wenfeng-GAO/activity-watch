# US-027 Window Title Context Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add best-effort macOS window title collection without letting missing titles or AppleScript failures block the capture flow.

**Architecture:** Extend the existing `src/main/context.ts` AppleScript wrapper with a dedicated window-title helper that reuses the current text-normalization behavior. Keep the new helper isolated and failure-tolerant so later capture persistence can opt into window-title enrichment without inheriting AppleScript errors.

**Tech Stack:** TypeScript, Vitest, Node child process wrappers, macOS `osascript`

---

### Task 1: Lock the best-effort contract in tests

**Files:**
- Modify: `tests/unit/main/context.test.ts`
- Modify: `src/main/context.ts`

**Step 1: Write the failing test**

```ts
it('returns a trimmed window title when osascript succeeds', async () => {
  const runCommand = vi.fn(async () => '  Inbox - Mail  \n');

  await expect(collectWindowTitle({ runCommand })).resolves.toEqual({
    windowTitle: 'Inbox - Mail',
  });
});

it('falls back to null when the window title command fails', async () => {
  const runCommand = vi.fn(async () => {
    throw new Error('osascript failed');
  });

  await expect(collectWindowTitle({ runCommand })).resolves.toEqual({
    windowTitle: null,
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/context.test.ts`
Expected: FAIL because `collectWindowTitle()` and its script constant do not exist yet.

**Step 3: Write minimal implementation**

```ts
export async function collectWindowTitle(
  options: { runCommand?: ContextCommandRunner } = {},
): Promise<{ windowTitle: string | null }> {
  const runCommand = options.runCommand ?? runContextCommand;

  try {
    const output = await runCommand(MACOS_OSASCRIPT_COMMAND, ['-e', WINDOW_TITLE_SCRIPT]);
    return { windowTitle: normalizeOptionalMacOsText(output) };
  } catch {
    return { windowTitle: null };
  }
}
```

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/context.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-027-window-title-context.md tests/unit/main/context.test.ts src/main/context.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add window title collector"
```
