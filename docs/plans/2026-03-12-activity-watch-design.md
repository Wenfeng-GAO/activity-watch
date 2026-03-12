# Activity Watch Design

**Date:** 2026-03-12

**Status:** Approved

**Goal:** Build a macOS menubar app that captures a screenshot every 10 minutes, uses a cloud multimodal model to infer current work activity, stores structured records locally, and writes a daily Markdown summary.

## Product Scope

### In Scope

- macOS personal desktop app
- Menubar-first interaction model
- Automatic screenshot capture every 10 minutes
- Capture context fields alongside the screenshot:
  - timestamp
  - frontmost app
  - window title when available
- Cloud multimodal model analysis per screenshot
- Local SQLite storage for samples, activities, and summaries
- Daily Markdown summary generation
- Screenshot retention with automatic cleanup
- Privacy controls:
  - excluded apps
  - pause / resume capture

### Out of Scope

- Multi-user support
- Server-side sync
- Browser extensions
- Keyboard or mouse tracking
- Offline vision inference
- Weekly or monthly summaries
- Custom user-defined activity taxonomies in v1

## Technical Direction

### Stack

- Electron
- TypeScript
- React for minimal settings and timeline UI
- SQLite via `better-sqlite3`
- `zod` for model response validation
- OpenAI-compatible model client abstraction
- Electron app data directory for screenshots, summaries, and logs

### Why This Stack

- Electron fits a long-running macOS menubar app with background scheduling, permissions, local storage, and future UI expansion.
- TypeScript helps keep model contracts, domain events, and storage boundaries explicit.
- SQLite is sufficient for a single-user local event log and avoids introducing a service dependency.

## Application Architecture

The app is a single local desktop application with a small renderer and most behavior in the Electron main process.

### Main Process Responsibilities

- app lifecycle
- tray creation and menu actions
- permission checks
- scheduling
- capture orchestration
- analysis queue
- summary generation
- local file cleanup

### Renderer Responsibilities

- settings form
- current status view
- recent timeline view
- manual actions:
  - capture now
  - generate summary now
  - pause / resume

### Shared Library Responsibilities

- domain types and enums
- database access
- model provider abstraction
- prompt generation
- response parsing and normalization
- summary aggregation logic

## Repository Layout

```text
activity-watch/
  docs/
    plans/
  src/
    main/
      index.ts
      tray.ts
      scheduler.ts
      permissions.ts
      capture.ts
      context.ts
      analysis-queue.ts
      summary-job.ts
      settings.ts
    preload/
      index.ts
    renderer/
      index.html
      main.tsx
      App.tsx
      pages/
        StatusPage.tsx
        SettingsPage.tsx
    lib/
      domain/
        types.ts
        config.ts
      storage/
        db.ts
        migrations.ts
        samples-repo.ts
        activities-repo.ts
        summaries-repo.ts
      analysis/
        provider.ts
        prompt.ts
        schema.ts
        normalize.ts
      summary/
        aggregate.ts
        markdown.ts
      utils/
        logger.ts
        paths.ts
        time.ts
  tests/
```

## Core Data Flow

1. App starts and initializes the database, paths, tray, and scheduler.
2. The scheduler checks whether capture is currently allowed.
3. If allowed, the app captures one screenshot and collects local context.
4. A `sample` record is written with `analysis_status = pending`.
5. The analysis queue sends the screenshot and context to a cloud multimodal model.
6. The JSON response is validated, normalized, and stored as an `activity`.
7. Once per day, the summary job aggregates all activities for the target day and writes a Markdown summary file.
8. Cleanup jobs remove screenshots older than the configured retention window while keeping structured records.

## Data Model

### `samples`

- `id`
- `captured_at`
- `image_path`
- `image_sha256`
- `frontmost_app`
- `window_title`
- `capture_source`
- `status`
  - `captured`
  - `skipped`
  - `deleted`
- `skip_reason`
- `analysis_status`
  - `pending`
  - `success`
  - `failed`
- `analysis_attempts`
- `error_message`
- `created_at`
- `updated_at`

### `activities`

- `id`
- `sample_id`
- `primary_activity`
- `category`
- `secondary_activity`
- `subject`
- `summary`
- `confidence`
- `evidence_json`
- `raw_model_json`
- `created_at`

### `daily_summaries`

- `id`
- `day`
- `markdown_path`
- `status`
- `generated_at`
- `input_sample_count`
- `raw_model_json`

### `app_settings`

- `key`
- `value`
- `updated_at`

## Activity Classification

Fixed v1 categories:

- `coding`
- `reading`
- `writing`
- `meeting`
- `chat`
- `review`
- `ops`
- `planning`
- `browsing`
- `unknown`

The database stores canonical English enum values. The UI and summary renderer map them to human-readable labels.

## Model Contracts

### Screenshot Analysis Input

- screenshot image
- capture timestamp
- frontmost app
- window title if available

### Screenshot Analysis Output

The app expects strict JSON:

```json
{
  "primary_activity": "coding",
  "category": "coding",
  "secondary_activity": "Editing Electron scheduler code in VS Code",
  "subject": "activity-watch",
  "summary": "Working on the menubar app scheduling and capture flow.",
  "confidence": 0.91,
  "evidence": [
    "VS Code window is visible",
    "TypeScript source is open",
    "Terminal shows npm development commands"
  ]
}
```

Rules:

- `category` must match the fixed enum set
- `confidence` must be a number from `0` to `1`
- if evidence is weak, the model should return `unknown`
- free-form speculation should be avoided

### Daily Summary Input

- all successful activities for the day
- grouped durations by category
- grouped segments by subject
- filtered low-confidence records

### Daily Summary Output

Markdown with sections:

- daily overview
- timeline
- key progress
- category breakdown
- follow-ups

## Privacy Model

### Local Storage

All screenshots, logs, SQLite data, and summaries are stored under:

```text
~/Library/Application Support/activity-watch/
```

Suggested layout:

```text
app.db
screenshots/YYYY-MM-DD/*.png
summaries/YYYY-MM-DD.md
logs/main.log
```

### Retention

- screenshots retained for 7 days by default
- structured activity records retained indefinitely
- Markdown summaries retained indefinitely

### Excluded Apps

If the frontmost app matches the exclusion list, the app does not capture a screenshot. It writes a `skipped` sample instead.

Default exclusions should include:

- password managers
- system settings
- finance or payment apps when identifiable

### Pause Controls

The tray menu supports:

- pause for 30 minutes
- pause for 1 hour
- pause until end of day
- resume immediately

## Permission Model

Required:

- Screen Recording

Optional:

- Notifications
- Launch at Login

The app should not require Accessibility in v1. Window title collection is best-effort only.

## Failure Handling

### Capture Failures

- log the error
- keep app alive
- retry on next scheduled interval

### Analysis Failures

- mark sample as failed
- record the error message
- retry up to 3 times with backoff

### Invalid Model JSON

- mark analysis as failed
- save diagnostic details
- never store unvalidated output as a successful activity

### Summary Failures

- mark summary row as failed
- allow manual regeneration

### Network Loss

- continue capturing samples
- keep them pending for later analysis
- process backlog after connectivity returns

## Menubar UX

Tray menu v1 should expose:

- current state
- next capture time
- today's sample count
- today's analyzed count
- open today's timeline
- capture now
- generate summary now
- pause options
- resume
- open settings
- open data directory
- quit

The primary UI should stay intentionally small. The utility is background-first, not dashboard-first.

## Configuration

Store general settings in SQLite or a local settings file.

Store secrets in macOS Keychain.

Config keys:

- `capture_interval_minutes`
- `summary_generate_time`
- `screenshot_retention_days`
- `excluded_apps`
- `pause_until`
- `model_provider`
- `model_base_url`
- `vision_model`
- `summary_model`
- `launch_at_login`
- `notifications_enabled`

Secret keys:

- `model_api_key`

## Logging and Observability

Record local logs for:

- app startup
- permission state
- capture start and end
- model request start and end
- retries
- summary generation
- cleanup runs

Never log:

- API keys
- raw screenshot bytes
- unnecessary sensitive content

## Delivery Milestones

### Milestone 1: Shell

- repo scaffold
- Electron app start
- tray icon and menu
- local paths and logger
- SQLite bootstrap

### Milestone 2: Capture and Persistence

- scheduled capture
- sample storage
- excluded app handling
- pause and resume

### Milestone 3: Analysis Pipeline

- provider abstraction
- cloud model call
- JSON validation
- activity creation
- retry flow

### Milestone 4: Summary Pipeline

- aggregation
- Markdown rendering
- daily file output
- manual regeneration

### Milestone 5: Hardening

- retention cleanup
- notification hooks
- launch at login
- better failure visibility

## Recommended Defaults

- capture interval: 10 minutes
- summary generation: 21:30
- screenshot retention: 7 days
- analysis retries: 3
- default mode: running after permissions are granted

## Known Risks

- multimodal model misclassification
- sensitive content being captured before exclusions are tuned
- macOS permission friction
- backlog growth during network failures
- long-running desktop stability issues

The design favors a stable local event pipeline with explicit controls over aggressive automation.
