# US-029 Analysis Schema Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a validated analysis response schema so multimodal model output is rejected early when it does not match the approved storage contract.

**Architecture:** Create a small `src/lib/analysis/schema.ts` module that owns the category enum and Zod object schema for raw model responses. Lock the contract with focused Vitest coverage that proves valid payloads parse and invalid category or confidence values are rejected.

**Tech Stack:** TypeScript, Zod, Vitest

---

### Task 1: Add the failing schema contract test

**Files:**
- Create: `tests/unit/analysis/schema.test.ts`
- Create: `src/lib/analysis/schema.ts`
- Modify: `package.json`
- Modify: `package-lock.json`

**Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';

import { analysisResultSchema } from '../../../src/lib/analysis/schema';

describe('analysisResultSchema', () => {
  it('parses a valid multimodal analysis payload', () => {
    const result = analysisResultSchema.parse({
      primary_activity: 'coding',
      category: 'coding',
      secondary_activity: 'editing tests',
      subject: 'activity-watch',
      summary: 'Working on the analysis schema story.',
      confidence: 0.91,
      evidence: ['VS Code is visible'],
    });

    expect(result.category).toBe('coding');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/analysis/schema.test.ts`
Expected: FAIL because the schema module does not exist yet.

**Step 3: Write minimal implementation**

```ts
export const analysisCategorySchema = z.enum([
  'coding',
  'reading',
  'writing',
  'meeting',
  'chat',
  'review',
  'ops',
  'planning',
  'browsing',
  'unknown',
]);

export const analysisResultSchema = z.object({
  primary_activity: z.string().min(1),
  category: analysisCategorySchema,
  secondary_activity: z.string().min(1).nullable(),
  subject: z.string().min(1),
  summary: z.string().min(1),
  confidence: z.number().min(0).max(1),
  evidence: z.array(z.string().min(1)).nullable(),
});
```

Also add `zod` to package dependencies so Node-side analysis helpers can import the schema.

**Step 4: Run test to verify it passes**

Run: `npm test -- --run tests/unit/analysis/schema.test.ts`
Expected: PASS

**Step 5: Run project checks**

Run: `npm test`
Run: `npm run typecheck`
Expected: both PASS

**Step 6: Commit**

```bash
git add package.json package-lock.json src/lib/analysis/schema.ts tests/unit/analysis/schema.test.ts scripts/ralph/prd.json scripts/ralph/progress.txt docs/plans/2026-03-12-us-029-analysis-schema.md
git commit -m "feat: add analysis response schema"
```
