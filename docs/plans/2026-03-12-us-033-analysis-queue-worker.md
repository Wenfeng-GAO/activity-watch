# US-033 Analysis Queue Worker Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a main-process analysis queue worker that loads pending captured samples, sends them through the provider pipeline, and persists successful activity records.

**Architecture:** Keep orchestration in `src/main/analysis-queue.ts` and reuse the existing prompt, provider, schema, normalization, and repository layers instead of duplicating parsing or SQL. Scope this story to the success path only: process captured samples with `analysis_status = pending`, create one activity row per sample, and mark the sample as `success`, leaving retry and failure bookkeeping for `US-034`.

**Tech Stack:** TypeScript, Vitest, better-sqlite3, zod

---

### Task 1: Lock the queue worker contract with an integration-style test

**Files:**
- Create: `tests/unit/main/analysis-queue.test.ts`
- Create: `src/main/analysis-queue.ts`
- Modify: `src/lib/storage/samples-repository.ts`
- Test: `tests/unit/main/analysis-queue.test.ts`

**Step 1: Write the failing test**

```ts
import { processPendingAnalyses } from '../../../src/main/analysis-queue';
```

Add one test that seeds an in-memory database with pending captured samples plus non-processable rows, runs the worker with a stub provider, and verifies:
- only pending captured samples are analyzed
- parsed and normalized output is written to `activities`
- processed samples are updated to `analysis_status = success`

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/main/analysis-queue.test.ts`
Expected: FAIL because the analysis queue module and pending-sample repository query do not exist yet.

**Step 3: Write minimal implementation**

```ts
export async function processPendingAnalyses(deps: AnalysisQueueDependencies) {
  for (const sample of deps.samplesRepository.listPendingCaptured()) {
    const prompt = buildScreenshotAnalysisPrompt(...);
    const providerResult = await deps.provider.analyzeScreenshot(prompt);
    const parsed = analysisResultSchema.parse(JSON.parse(providerResult.rawText));
    const normalized = normalizeAnalysisResult(parsed);

    deps.activitiesRepository.create(...);
    deps.samplesRepository.update(sample.id, { analysisStatus: 'success' });
  }
}
```

Keep the implementation sequential and deterministic. Do not add retry counters, max-attempt logic, or failure recovery in this story.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/main/analysis-queue.test.ts`
Expected: PASS

**Step 5: Run project checks**

Run: `npm test`
Run: `npm run typecheck`
Expected: both PASS

**Step 6: Commit**

```bash
git add docs/plans/2026-03-12-us-033-analysis-queue-worker.md src/main/analysis-queue.ts src/lib/storage/samples-repository.ts tests/unit/main/analysis-queue.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add analysis queue worker"
```
