# US-044 Recent Timeline List Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Render recent activity timeline segments on the status page with a visible time range and summary.

**Architecture:** Keep the change inside the existing props-driven `StatusPage` renderer component. Add a typed timeline prop plus a small pure time-range formatter so the view stays testable with `react-dom/server` and does not require preload or main-process wiring yet.

**Tech Stack:** React, TypeScript, Vitest, `react-dom/server`

---

### Task 1: Add renderer coverage for recent timeline items

**Files:**
- Create: `docs/plans/2026-03-12-us-044-recent-timeline-list.md`
- Modify: `tests/unit/renderer/status-page.test.ts`
- Modify: `src/renderer/pages/StatusPage.tsx`

**Step 1: Write the failing test**

Extend the existing status page renderer test so it:
- passes one or more recent timeline segments into `StatusPage`
- asserts the HTML contains a stable recent-timeline heading
- verifies each item renders a formatted time range plus summary text

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/renderer/status-page.test.ts`
Expected: FAIL because `StatusPage` does not yet accept or render timeline items.

**Step 3: Write minimal implementation**

Update `StatusPage` to:
- accept an optional `recentTimeline` prop with typed segment items
- render a recent timeline section
- format ISO timestamps into a deterministic `HH:MM-HH:MM UTC` label
- show an empty-state message when no recent items exist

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
git add docs/plans/2026-03-12-us-044-recent-timeline-list.md src/renderer/pages/StatusPage.tsx tests/unit/renderer/status-page.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add recent timeline list"
```
