# US-034 Onboarding Model Configuration Page

## Goal

Render the onboarding `model` step as a real form surface so first-run users can review and edit the OpenAI-compatible endpoint, model names, and API key before the later review and completion stories wire persistence.

## Approach

1. Keep onboarding model data as renderer state in `OnboardingApp`, not in the page component.
2. Define the onboarding model config DTO in `src/shared/onboarding.ts` so later review/completion stories can reuse the same shape.
3. Reuse `createDefaultSettings()` for initial base URL and model defaults, while leaving the API key blank by default.
4. Render field-level visible validation text directly in `OnboardingPage` from a pure renderer helper. Validation is intentionally minimal for this story: trimmed empty values are `required`, otherwise `ready`.

## Boundaries

- No IPC save/load wiring in this story.
- No connection test in this story.
- No onboarding completion logic in this story.
- Browser verification still requires a manual pass because no `dev-browser` skill/tooling is available in this environment.
