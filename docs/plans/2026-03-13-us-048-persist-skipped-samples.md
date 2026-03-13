# Persist Skipped Samples Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make skipped capture outcomes a first-class persisted result shape so pause/permission/excluded-app skips can be stored explicitly without creating analysis work.

**Architecture:** Keep the change centered in `src/main/capture.ts` by adding a small helper that builds a persisted skipped-sample payload with generated IDs and timestamps, then lock its persistence behavior through existing repository-based tests. Reuse the repository's current pending-captured query as the proof that skipped rows never become analysis queue candidates.

**Tech Stack:** TypeScript, NodeNext modules, Vitest, better-sqlite3

---

### Task 1: Lock skipped-result creation and persistence in tests

**Files:**
- Modify: `tests/unit/main/capture.test.ts`
- Modify: `tests/unit/main/capture-persistence.test.ts`

**Step 1: Write the failing test**

Add coverage that:
- `createSkippedCaptureResult()` builds a skipped result with generated `id`, `createdAt`, and `updatedAt`
- the helper can represent permission-driven skips as a persisted skip reason
- persisting that skipped result stores no image metadata and leaves `listPendingCaptured()` empty

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/main/capture.test.ts tests/unit/main/capture-persistence.test.ts`

Expected: FAIL because `createSkippedCaptureResult()` does not exist yet.

**Step 3: Write minimal implementation**

Add the helper and supporting input/dependency types in `src/main/capture.ts`, then export the new surface from `src/main/index.ts`.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/main/capture.test.ts tests/unit/main/capture-persistence.test.ts`

Expected: PASS

### Task 2: Verify branch quality and update Ralph tracking

**Files:**
- Modify: `src/main/capture.ts`
- Modify: `src/main/index.ts`
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Run focused and branch-level checks**

Run:
- `npx vitest run tests/unit/main/capture.test.ts tests/unit/main/capture-persistence.test.ts tests/unit/storage/samples-repository.test.ts tests/unit/main/analysis-queue.test.ts`
- `npm run typecheck`
- `npx vitest run $(git ls-files -- 'tests/**/*.test.ts' 'tests/*.test.ts')`

Expected: PASS

**Step 2: Update Ralph tracking files**

Set `US-048.passes` to `true` in `scripts/ralph/prd.json` and append a new progress entry to `scripts/ralph/progress.txt` with files changed, checks run, and reusable learnings.

**Step 3: Commit**

```bash
git add docs/plans/2026-03-13-us-048-persist-skipped-samples.md src/main/capture.ts src/main/index.ts tests/unit/main/capture.test.ts tests/unit/main/capture-persistence.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: persist skipped samples"
```
