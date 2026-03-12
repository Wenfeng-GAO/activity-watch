# US-032 Normalize Analysis Output Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a normalization helper that converts validated raw analysis responses into the camelCase, storage-ready activity shape used by later queue and repository code.

**Architecture:** Keep the normalization logic in a small pure module at `src/lib/analysis/normalize.ts`. Accept the already-validated raw schema type from `schema.ts`, normalize textual fields into stable whitespace-trimmed values, preserve canonical category/confidence values, and collapse optional noisy fields into `null` so later queue code can pass the result directly into repository creation.

**Tech Stack:** TypeScript, Vitest, Zod-inferred types

---

### Task 1: Lock the normalization contract with focused tests

**Files:**
- Create: `src/lib/analysis/normalize.ts`
- Create: `tests/unit/analysis/normalize.test.ts`

**Step 1: Write the failing test**

```ts
import { normalizeAnalysisResult } from '../../../src/lib/analysis/normalize';
```

Add one test that verifies a validated raw response is converted from snake_case into the repository-friendly camelCase shape, and one test that verifies optional noisy values are collapsed to `null` while required text fields are whitespace-normalized.

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/analysis/normalize.test.ts`
Expected: FAIL because the normalization module does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function normalizeAnalysisResult(result: AnalysisResult) {
  return {
    primaryActivity: normalizeText(result.primary_activity),
    category: result.category,
    secondaryActivity: normalizeOptionalText(result.secondary_activity),
    subject: normalizeText(result.subject),
    summary: normalizeText(result.summary),
    confidence: result.confidence,
    evidence: normalizeStringArray(result.evidence),
  };
}
```

Keep the module pure and focused: no ID generation, no database writes, and no provider JSON parsing.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/analysis/normalize.test.ts`
Expected: PASS

**Step 5: Run project checks**

Run: `npm test`
Run: `npm run typecheck`
Expected: both PASS

**Step 6: Commit**

```bash
git add docs/plans/2026-03-12-us-032-normalize-analysis-output.md src/lib/analysis/normalize.ts tests/unit/analysis/normalize.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: normalize analysis output"
```
