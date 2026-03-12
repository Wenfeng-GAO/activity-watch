# US-031 Vision Provider Client Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a provider abstraction for screenshot analysis plus one OpenAI-compatible client that turns the existing prompt contract into a multimodal HTTP request and returns the raw model output text.

**Architecture:** Keep provider logic in `src/lib/analysis/provider.ts` so later queue orchestration can depend on one narrow `analyzeScreenshot()` interface. The concrete OpenAI-compatible client should accept injected `fetch` and `readFile` dependencies for isolated tests, encode local screenshots as data URLs, and leave JSON parsing and schema validation to later stories.

**Tech Stack:** TypeScript, Vitest, Node `fetch`, filesystem buffers

---

### Task 1: Lock the provider contract with focused tests

**Files:**
- Create: `src/lib/analysis/provider.ts`
- Create: `tests/unit/analysis/provider.test.ts`

**Step 1: Write the failing test**

```ts
import { createOpenAiCompatibleVisionProvider } from '../../../src/lib/analysis/provider';
```

Add one test that verifies request mapping from `buildScreenshotAnalysisPrompt()` into an OpenAI-compatible `/chat/completions` body, and one test that verifies the client returns the first assistant text payload.

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/analysis/provider.test.ts`
Expected: FAIL because the provider module does not exist yet.

**Step 3: Write minimal implementation**

```ts
export interface ScreenshotAnalysisProvider {
  analyzeScreenshot(prompt: ScreenshotAnalysisPrompt): Promise<{ rawText: string }>;
}

export function createOpenAiCompatibleVisionProvider(...) {
  return {
    async analyzeScreenshot(prompt) {
      // read file
      // build data URL
      // POST /chat/completions
      // return first text response
    },
  };
}
```

Keep the implementation minimal: no schema parsing, no settings wiring, and no queue integration yet.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/analysis/provider.test.ts`
Expected: PASS

**Step 5: Run project checks**

Run: `npm test`
Run: `npm run typecheck`
Expected: both PASS

**Step 6: Commit**

```bash
git add docs/plans/2026-03-12-us-031-vision-provider-client.md src/lib/analysis/provider.ts tests/unit/analysis/provider.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt
git commit -m "feat: add vision provider client"
```
