# Activity Watch User Guide

This guide is for the current repository-backed macOS build of Activity Watch. It uses the real commands and paths that exist in this repo today, and it calls out where live macOS verification is still required.

## Install

Requirements:

- macOS for real screenshot, notification, and launch-at-login behavior
- Node.js that can run the current Electron toolchain
- `npm` 10.x as declared in `package.json`

Install dependencies from the project root:

```bash
npm install
```

For a local development session, start the Electron + Vite app with:

```bash
npm run dev
```

For the packaged unsigned app flow, build the app bundle with:

```bash
npm run package:mac:unsigned
```

The packaged app is generated under:

- `dist/`
- `dist/mac*/Activity Watch.app`

Useful verification commands before or after packaging:

```bash
npm run typecheck
npm test
```

For release candidate verification, prefer the single repo command:

```bash
npm run verify:release-candidate
```

This command runs typecheck, Electron build, the key automated end-to-end workflows, and then a tracked-file full Vitest pass so release checks are not polluted by unrelated untracked local WIP tests.

## First Run

On the first successful launch, Activity Watch is expected to guide you through onboarding before normal background capture begins.

The onboarding flow covers four steps:

1. Welcome
2. Permissions
3. Model Setup
4. Review

What to do during first run:

1. Launch the packaged app from `dist/mac*/Activity Watch.app`, or use `npm run dev` for a development session.
2. Read the onboarding summary so you know screenshots stay local while model requests go to your configured provider.
3. Grant the required permissions described below.
4. Fill in model settings and provide a valid `model_api_key`.
5. Finish the review step to save settings and switch the runtime toward normal operation.

If you close the onboarding or settings window, the app is designed to keep running in the macOS menubar instead of quitting immediately. Reopening the app should reveal the existing app surface instead of starting a second background instance.

## Permissions

Activity Watch currently depends on these macOS permissions:

- `Screen Recording`: required. Without it, screenshot capture cannot read the screen.
- `Notifications`: required for the current onboarding readiness flow and for local completion/failure notifications.
- `Accessibility`: optional for v1. It helps with front-window title capture, but failure to read the title should not block screenshot capture.
- `Launch at Login`: optional. It only controls whether the app starts automatically after login.

If onboarding shows `Needs review` or `Denied`, open macOS `System Settings` and update the app under `Privacy & Security`, then run the onboarding permission recheck again.

## Model Configuration

The current settings contract supports one provider:

- `openai-compatible`

Default model settings come from `src/lib/domain/config.ts`:

- `modelBaseUrl`: `https://api.openai.com/v1`
- `visionModel`: `gpt-4.1-mini`
- `summaryModel`: `gpt-4.1-mini`

The `model_api_key` must not be committed into repo files or saved into test data. Activity Watch stores it in macOS `Keychain` under the app service instead of the SQLite settings table.

Recommended setup steps:

1. Set `Base URL` to your OpenAI-compatible endpoint.
2. Set `Vision Model` and `Summary Model` to models that your provider reports from `GET /models`.
3. Enter the `model_api_key`.
4. Use `Test Connection` before relying on summaries or activity analysis.

Connection test failures currently map to a few concrete cases:

- Missing model fields such as `modelBaseUrl`, `visionModel`, or `summaryModel`
- Missing `model_api_key`
- Provider request failure
- Configured model not returned by the provider

## Tray Actions

Once the app is running in the menubar, the tray menu currently exposes these runtime actions:

- `Capture Now`
- `Generate Summary Now`
- `Delete Today's Data`
- `Open Summaries Folder`
- `Open Data Directory`
- `Pause` -> `For 30 Minutes`
- `Pause` -> `For 1 Hour`
- `Pause` -> `Until End of Day`
- `Resume`
- `Quit Activity Watch`

The tray also shows live status labels for:

- current runtime state
- next capture timing
- today's sample and analyzed counts

Use `Pause` when you want to stop scheduled capture temporarily. Use `Resume` to return to normal runtime after a pause.

Use `Capture Now` when you want an immediate sample through the same main capture pipeline used by scheduled work. Use `Generate Summary Now` when you want to regenerate the current day's Markdown summary without waiting for the scheduled summary time.

## Retention and Cleanup

Current default settings:

- capture interval: `10` minutes
- screenshot retention: `7` days
- daily summary time: `21:30`
- launch at login: `false`

Current default excluded apps:

- `1Password`
- `Messages`
- `Keychain Access`
- `System Settings`

Retention behavior:

- screenshots are stored locally and old screenshots are cleaned up according to `screenshotRetentionDays`
- daily summaries are written as Markdown files under the summaries directory
- excluded apps stay out of capture when the frontmost app matches the configured excluded list

`Delete Today's Data` is destructive. It removes today's local artifacts and records for the local calendar day:

- screenshot files for today's samples
- today's summary Markdown file, if it exists
- sample rows for today
- activity rows linked to those samples
- the daily summary row for today, if it exists

## Files and Paths

The packaged app bundle is written to:

- `dist/mac*/Activity Watch.app`

Runtime data is organized under one application data root:

- `<appDataDir>/screenshots`
- `<appDataDir>/summaries`
- `<appDataDir>/logs`

Current file layout conventions:

- screenshots: `<appDataDir>/screenshots/YYYY-MM-DD/<captured-at-iso>.png`
- summaries: `<appDataDir>/summaries/YYYY-MM-DD.md`
- logs: `<appDataDir>/logs/activity-watch.log`

If you need to inspect generated files quickly, use these tray actions:

- `Open Summaries Folder`
- `Open Data Directory`

## Manual Acceptance Checklist

Use this checklist when you need a human pass over the current product workflow on macOS. Each item references the concrete commands, UI labels, tray actions, and filesystem paths that exist in this repository today.

### 1. First Run And Onboarding

- Start the app with `npm run dev`, or launch `dist/mac*/Activity Watch.app`.
- Confirm the first-run flow opens onboarding instead of dropping straight into background capture.
- Step through `Welcome` -> `Permissions` -> `Model Setup` -> `Review`.
- In `Model Setup`, fill `Base URL`, `Vision Model`, `Summary Model`, and a valid `model_api_key`, then use `Test Connection`.
- Finish the review step and confirm the app saves successfully instead of blocking on already-satisfied fields.

### 2. Tray Presence And Runtime Status

- After onboarding completes, close the renderer window and confirm the app stays alive in the macOS menubar.
- Open the tray and confirm these actions are present: `Capture Now`, `Generate Summary Now`, `Delete Today's Data`, `Open Summaries Folder`, `Open Data Directory`, `Pause`, `Resume`, and `Quit Activity Watch`.
- Confirm the tray also shows a live runtime label plus today's sample and analyzed counters.
- Re-open the app and confirm it reveals the existing surface instead of creating a second instance.

### 3. Permissions Recovery

- From onboarding `Permissions`, verify `Screen Recording` and `Notifications` are shown as required checks.
- If either permission is missing, open macOS `System Settings` -> `Privacy & Security` and grant the missing permission for Activity Watch.
- Return to the app and trigger the onboarding permission recheck.
- Confirm the permission state moves out of the blocked state once macOS grants access.

### 4. Manual Capture

- Use the tray action `Capture Now`.
- Confirm the runtime does not error and that a new screenshot file appears under `<appDataDir>/screenshots/YYYY-MM-DD/`.
- Use `Open Data Directory` if you need to inspect the application data root directly.
- Confirm the tray sample count increases after the capture completes.

### 5. Activity Analysis Output

- After a successful capture, inspect the local outputs through `Open Data Directory`.
- Confirm operational logs continue to write to `<appDataDir>/logs/activity-watch.log`.
- Confirm the latest capture is represented in local activity data and the tray analyzed count eventually increases after analysis finishes.
- If analysis does not complete, re-check the settings window `Model Configuration` section and run `Test Connection` again.

### 6. Daily Summary Generation

- Use the tray action `Generate Summary Now`.
- Open the summaries directory through `Open Summaries Folder`.
- Confirm today's Markdown file is written to `<appDataDir>/summaries/YYYY-MM-DD.md`.
- Open the generated file and confirm it contains the current day's synthesized activity summary instead of an empty placeholder.

### 7. Delete Today

- Before cleanup, confirm today's screenshot and summary artifacts exist under `<appDataDir>/screenshots` and `<appDataDir>/summaries`.
- Use the tray action `Delete Today's Data`.
- Confirm today's screenshot files are removed, today's summary Markdown file is removed if it existed, and the tray counters drop to reflect the deleted local-day data.
- Re-open `Open Data Directory` or `Open Summaries Folder` to verify the deletion happened on disk.

### 8. Launch At Login

- Open the settings surface and find the `Launch at Login` toggle near the bottom of the form.
- Enable `Launch at Login`, click `Save Settings`, then reopen the settings surface and confirm the toggle stays enabled.
- Disable `Launch at Login`, click `Save Settings`, then confirm the toggle stays disabled after reloading settings.
- For a live macOS verification pass, log out or reboot and confirm Activity Watch follows the saved launch-at-login state.

## Troubleshooting

### Packaging fails

Run `npm run verify:sqlite-runtime` first. If that fails, fix the Node/Electron runtime mismatch before debugging packaging. If the runtime check passes but `npm run package:mac:unsigned` still fails, inspect the `electron-builder` error output for the remaining macOS packaging issue.

### Onboarding cannot complete

Check these first:

- `Screen Recording` permission is granted
- `Notifications` permission is granted
- `modelBaseUrl`, `visionModel`, and `summaryModel` are not blank
- `model_api_key` is present and valid

### Model connection test fails

Common causes:

- the endpoint does not support the OpenAI-compatible `/models` request
- the API key is missing or invalid
- the configured model names are not returned by the provider
- the provider returned a non-2xx status

### Keychain save or delete fails

If the app reports that it cannot save or delete the API key in `Keychain`, check macOS Keychain access for the app and retry the operation.

### Capture or summary output is missing

Use `Open Data Directory` and `Open Summaries Folder` from the tray to inspect local outputs directly:

- screenshots should appear under `<appDataDir>/screenshots`
- daily summaries should appear under `<appDataDir>/summaries`
- operational logs should appear under `<appDataDir>/logs/activity-watch.log`

If outputs are still missing, run:

```bash
npm run typecheck
npm test
```

Before cutting a release candidate, run:

```bash
npm run verify:release-candidate
```

Then re-run the app and verify the required permissions on macOS again.
