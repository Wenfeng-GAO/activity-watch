# US-026 Model Connection Test Service Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add one main-process service that validates OpenAI-compatible model connectivity using the current settings plus a stored or provided API key and returns explicit UI-safe success/failure payloads.

**Architecture:** Keep connection testing in a dedicated `src/main/model-connection-service.ts` module with injected `fetch` and settings-secret access seams. The service should validate required fields before making any request, hit one lightweight OpenAI-compatible endpoint, and translate transport/provider failures into a typed result union so later preload/onboarding/UI work can reuse the same contract unchanged.

**Tech Stack:** TypeScript, Vitest, Web Fetch API, NodeNext modules

---

### Task 1: Lock the service contract with failing tests

**Files:**
- Create: `tests/unit/main/model-connection-service.test.ts`
- Create: `src/main/model-connection-service.ts`
- Modify: `src/main/index.ts`

**Step 1: Write the failing tests**

```ts
it('returns a validation failure without calling fetch when model config is incomplete', async () => {
  const service = createActivityWatchModelConnectionTestService(/* ... */);

  await expect(service.testConnection()).resolves.toEqual({
    status: 'failed',
    reason: 'missing-model-config',
    message: '...'
  });
});

it('returns success when the provider models endpoint accepts the configured credentials', async () => {
  const service = createActivityWatchModelConnectionTestService(/* ... */);

  await expect(service.testConnection()).resolves.toEqual({
    status: 'connected',
    provider: 'openai-compatible',
    model: 'gpt-4.1-mini',
    message: '...'
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/main/model-connection-service.test.ts`
Expected: FAIL because `src/main/model-connection-service.ts` does not exist yet.

**Step 3: Write minimal implementation**

```ts
export function createActivityWatchModelConnectionTestService() {
  return {
    async testConnection() {
      // validate config, call provider, map result union
    },
  };
}
```

Keep the request surface minimal by using the configured base URL plus API key, and return UI-safe messages rather than raw exceptions.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/main/model-connection-service.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add docs/plans/2026-03-13-us-026-model-connection-service.md src/main/model-connection-service.ts src/main/index.ts tests/unit/main/model-connection-service.test.ts
git commit -m "feat: add model connection test service"
```
