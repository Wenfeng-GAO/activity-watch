# US-042 Status Page Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Render a dedicated status page in the renderer that shows the current app state plus today's sample and analyzed counters.

**Architecture:** Add a small pure `StatusPage` React component under `src/renderer/pages/` and let `App` provide a minimal default view model for now. Keep the story scoped to presentation only: no preload or main-process status bridge yet, and test the rendered copy in the existing Node-based Vitest setup via `react-dom/server`.

**Tech Stack:** React, TypeScript, Vitest, `react-dom/server`

---

### Task 1: Add renderer coverage for the status page

**Files:**
- Create: `docs/plans/2026-03-12-us-042-status-page.md`
- Create: `tests/unit/renderer/status-page.test.ts`
- Create: `src/renderer/pages/StatusPage.tsx`
- Modify: `src/renderer/App.tsx`

**Step 1: Write the failing test**

Add a focused renderer test that:
- renders `StatusPage` with an explicit state label plus sample and analyzed counts
- asserts the HTML contains those values
- verifies the page heading is present so the status view has a stable top-level entry point

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/renderer/status-page.test.ts`
Expected: FAIL because `src/renderer/pages/StatusPage.tsx` does not exist yet.

**Step 3: Write minimal implementation**

Create `StatusPage` to:
- accept a typed props object with `stateLabel`, `todaySampleCount`, and `todayAnalyzedCount`
- render a heading plus the three visible values in stable text labels

Update `App` to:
- render `StatusPage`
- provide a minimal default status model such as `Running`, `0`, and `0`

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/renderer/status-page.test.ts`
Expected: PASS

**Step 5: Run project verification**

Run:
- `npm test`
- `npm run typecheck`

Expected: PASS

**Step 6: Commit**

```bash
git add docs/plans/2026-03-12-us-042-status-page.md src/renderer/App.tsx src/renderer/pages/StatusPage.tsx tests/unit/renderer/status-page.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add status page"
```
