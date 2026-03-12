# US-010 Tray Runtime State Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Render runtime state, next capture text, and daily counters into tray labels, and refresh the existing tray menu whenever runtime state changes.

**Architecture:** Keep tray presentation split into two seams: a pure formatter that turns `ActivityWatchRuntimeState` into a user-visible status label, and a subscription bridge that watches the shared runtime state controller and feeds fresh snapshots into the existing tray refresh helper. This keeps Electron-specific tray ownership in `electron-tray.ts`, menu rendering in `tray-refresh.ts`, and live state wiring testable in plain Vitest.

**Tech Stack:** TypeScript, Vitest, Electron type-only imports

---

### Task 1: Lock tray state presentation with failing tests

**Files:**
- Create: `tests/unit/main/tray-runtime-state.test.ts`
- Create: `src/main/tray-runtime-state.ts`
- Modify: `src/main/index.ts`

**Step 1: Write the failing tests**

```ts
it('formats runtime states into tray-friendly labels', () => {
  expect(formatActivityWatchTrayStateLabel({ kind: 'running' })).toBe('Running');
});

it('refreshes the tray immediately and on later runtime-state changes', () => {
  const participant = createRuntimeStateTrayRefreshParticipant(/* ... */);
  participant.start();
  runtimeState.setState({ kind: 'running' });

  expect(refreshTray).toHaveBeenCalledTimes(2);
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/tray-runtime-state.test.ts`
Expected: FAIL because `src/main/tray-runtime-state.ts` does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function formatActivityWatchTrayStateLabel() {
  return 'Running';
}
```

Then expand it until it covers the supported runtime states and the participant subscribes/unsubscribes cleanly.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/tray-runtime-state.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-12-us-010-tray-runtime-state.md src/main/tray-runtime-state.ts src/main/index.ts tests/unit/main/tray-runtime-state.test.ts
git commit -m "feat: show runtime state in tray"
```
