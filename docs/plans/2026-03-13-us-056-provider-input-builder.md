# US-056 Provider Input Builder Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add one main-process builder that turns a captured screenshot path plus context metadata into a provider-ready analysis input, then update provider execution to consume that structured payload.

**Architecture:** Keep screenshot file loading and MIME inference in a dedicated `src/main/provider-input.ts` helper that builds on the existing analysis prompt builder. Keep the provider adapter focused on transport by accepting prebuilt `ScreenshotAnalysisProviderInput` instead of reading files itself, and verify the queue/provider surfaces through targeted unit tests before running branch-level checks.

**Tech Stack:** TypeScript, Vitest, Electron main-process modules, NodeNext imports

---

### Task 1: Lock the provider input builder contract

**Files:**
- Create: `docs/plans/2026-03-13-us-056-provider-input-builder.md`
- Modify: `tests/unit/main/provider-input.test.ts`

**Step 1: Write the failing test**

Add coverage that `buildScreenshotAnalysisProviderInput()` reads screenshot bytes, infers the media type from the path, and preserves capture context in the returned provider payload.

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/main/provider-input.test.ts`
Expected: FAIL because the builder contract is missing or incomplete.

**Step 3: Write minimal implementation**

Implement `src/main/provider-input.ts` so it composes `buildScreenshotAnalysisPrompt()` with injected file reads and returns a `ScreenshotAnalysisProviderInput`.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/main/provider-input.test.ts`
Expected: PASS

### Task 2: Move file-loading responsibility out of the provider adapter

**Files:**
- Modify: `src/lib/analysis/provider.ts`
- Modify: `src/main/index.ts`
- Modify: `tests/unit/analysis/provider.test.ts`
- Modify: `tests/unit/main/analysis-queue.test.ts`

**Step 1: Write the failing test**

Add or update provider tests so `createOpenAiCompatibleVisionProvider()` must accept a structured input with `system`, `user`, `screenshot`, and `context` fields and encode the provided bytes/media type without reading from disk itself.

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/analysis/provider.test.ts tests/unit/main/analysis-queue.test.ts`
Expected: FAIL because the provider contract or exported main-process surface still assumes prompt/file loading responsibilities.

**Step 3: Write minimal implementation**

Update the provider interface and adapter to accept `ScreenshotAnalysisProviderInput`, then export the new builder surface from `src/main/index.ts` so queue-level code can compose it explicitly.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/main/provider-input.test.ts tests/unit/analysis/provider.test.ts tests/unit/main/analysis-queue.test.ts`
Expected: PASS

### Task 3: Verify branch-level quality gates

**Files:**
- Modify: `scripts/ralph/prd.json`
- Modify: `scripts/ralph/progress.txt`

**Step 1: Run the required checks**

Run: `npm run typecheck`
Run: `npm test`
Expected: PASS on the local default branch

**Step 2: Record story completion**

Set `US-056.passes` to `true` in `scripts/ralph/prd.json` and append the verification evidence and reusable learnings to `scripts/ralph/progress.txt`.
