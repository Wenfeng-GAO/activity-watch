# US-041 Launch At Login Integration

## Goal

Make `launchAtLogin` read and write the real macOS login-item integration so the settings flow reflects system state instead of only persisting a boolean in SQLite.

## Approach

1. Extend the launch-at-login adapter with a read path for Electron `app.getLoginItemSettings()`.
2. Move launch-at-login synchronization into `createActivityWatchSettingsService()` so `load()` can return the real system value and `save()` can persist plus sync through one service boundary.
3. Remove the duplicate IPC-layer sync and keep tests focused on the service and adapter seams.

## Boundaries

- No renderer UI changes beyond the existing settings flow consuming the updated service result.
- No browser verification in this environment; this story is covered by unit tests and typecheck only.
