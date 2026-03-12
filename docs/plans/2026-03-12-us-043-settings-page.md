# US-043 Settings Page Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Render a dedicated renderer settings page that lets the user adjust capture interval, screenshot retention, summary time, and excluded apps, then persist those changes through the existing preload settings bridge.

**Architecture:** Keep the page split between a small presentational `SettingsPage` component and tiny renderer-side helpers that translate between typed `AppSettings` values and form-friendly strings. Let `App` own the load/save wiring against `globalThis.activityWatch.settings`, while tests stay in the current Node-only Vitest setup by asserting server-rendered markup plus pure preload-facing helpers.

**Tech Stack:** React, TypeScript, Vitest, `react-dom/server`

---

### Task 1: Add settings page coverage first

**Files:**
- Create: `docs/plans/2026-03-12-us-043-settings-page.md`
- Create: `tests/unit/renderer/settings-page.test.ts`
- Create: `src/renderer/pages/SettingsPage.tsx`
- Modify: `src/renderer/App.tsx`

**Step 1: Write the failing test**

Add a focused renderer test that:
- renders `SettingsPage` with explicit values for capture interval, retention, summary time, and excluded apps
- asserts the HTML contains the visible settings labels, current values, and a save action
- verifies renderer helpers call `activityWatch.settings.load()` and `activityWatch.settings.save()` while converting the excluded-apps textarea to and from the typed array contract

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/renderer/settings-page.test.ts`
Expected: FAIL because `src/renderer/pages/SettingsPage.tsx` and the renderer settings helpers do not exist yet.

**Step 3: Write minimal implementation**

Create `SettingsPage` to:
- accept a typed string-based form model for the four editable fields
- render stable labels and a submit button
- stay presentational, with optional callbacks for field changes and save submission

Update `App` to:
- own the settings form state
- load initial values from `globalThis.activityWatch.settings.load()`
- save changes through `globalThis.activityWatch.settings.save()`
- reuse pure conversion helpers so load/save behavior stays unit testable without DOM tooling

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/renderer/settings-page.test.ts`
Expected: PASS

**Step 5: Run project verification**

Run:
- `npm test`
- `npm run typecheck`

Expected: PASS

**Step 6: Commit**

```bash
git add docs/plans/2026-03-12-us-043-settings-page.md src/renderer/App.tsx src/renderer/pages/SettingsPage.tsx tests/unit/renderer/settings-page.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add settings page"
```
