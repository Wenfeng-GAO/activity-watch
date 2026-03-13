# Main Entry Onboarding E2E Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a real Electron main-process entry that starts the app shell and prove first launch opens onboarding through an end-to-end startup test.

**Architecture:** Keep `src/main/index.ts` as the pure main-process barrel used by existing unit and harness tests. Add a dedicated `src/main/entry.ts` that wires Electron runtime objects into the existing bootstrap/window/service factories, then point `electron.vite.config.ts` at that entry. Lock the regression with a startup integration test that exercises the entry wiring rather than only isolated factories.

**Tech Stack:** Electron, electron-vite, TypeScript, better-sqlite3, Vitest

---

### Task 1: Add a failing startup integration test

**Files:**
- Create: `tests/integration/main-entry-startup.test.ts`
- Modify: `tests/electron-vite-config.test.ts`

**Step 1: Write the failing test**

Add a test that imports the new startup factory from `src/main/entry.ts`, injects mocked Electron dependencies, runs one startup pass, and asserts:
- bootstrap startup is invoked
- first-launch runtime state reveals the onboarding surface
- the config points Electron main input at `src/main/entry.ts`

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/integration/main-entry-startup.test.ts tests/electron-vite-config.test.ts`

Expected: FAIL because `src/main/entry.ts` does not exist and the Vite config still points at `src/main/index.ts`.

### Task 2: Implement the minimal real main entry

**Files:**
- Create: `src/main/entry.ts`
- Modify: `electron.vite.config.ts`

**Step 1: Write minimal implementation**

Implement a startup entry that:
- creates the runtime state controller with `kind: 'onboarding'`
- builds reusable onboarding and settings window controllers
- exposes a windows bootstrap participant that opens onboarding on first startup and reveals the current surface on re-entry
- creates the existing app bootstrap container and starts it from Electron `whenReady`
- exports a testable startup factory while avoiding side effects during Vitest imports

**Step 2: Run focused tests**

Run: `npm test -- --run tests/integration/main-entry-startup.test.ts tests/electron-vite-config.test.ts`

Expected: PASS

### Task 3: Verify no existing startup-level regressions

**Files:**
- Modify only if tests reveal missing wiring

**Step 1: Run related smoke/integration tests**

Run: `npm test -- --run tests/smoke/app-shell.test.ts tests/integration/onboarding-workflow.test.ts tests/integration/settings-tray-workflow.test.ts`

Expected: PASS
