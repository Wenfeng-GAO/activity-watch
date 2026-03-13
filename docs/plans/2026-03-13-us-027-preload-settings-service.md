# US-027 Preload Settings Service Implementation Plan

**Goal:** Expose the main-process settings service to renderer code through a typed preload facade, while keeping the save contract aligned with the service's secret-aware input shape.

**Architecture:** Define the save payload once in `src/shared/settings.ts`, then thread that shared contract unchanged through preload, renderer helpers, and settings IPC. The renderer should keep talking to `activityWatch.settings`, and only the preload/IPC bridge layers should know about channel transport.

**Files:**
- `src/shared/settings.ts`
- `src/preload/index.ts`
- `src/main/settings-ipc.ts`
- `src/main/settings-service.ts`
- `src/renderer/App.tsx`
- `tests/unit/preload/index.test.ts`
- `tests/unit/main/settings-ipc.test.ts`
- `tests/unit/renderer/settings-page.test.ts`

**Steps:**
1. Lock the new save payload shape in preload, IPC, and renderer unit tests.
2. Add the shared settings save input type and reuse it across the bridge layers.
3. Update renderer helpers to send `{ settings }` through preload without importing Electron directly.
4. Re-run focused tests, then run branch-level typecheck and tracked-file Vitest verification.
