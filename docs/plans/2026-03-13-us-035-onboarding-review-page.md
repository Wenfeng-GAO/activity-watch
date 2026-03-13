# US-035 Onboarding Defaults Review Page

## Goal

Render the onboarding `review` step as a real defaults summary so first-run users can confirm the initial capture cadence, summary schedule, retention policy, excluded apps list, and launch-at-login behavior before later stories wire readiness gating and persistence.

## Approach

1. Introduce a shared onboarding review-settings DTO that only carries the settings this step needs to summarize.
2. Reuse `createDefaultSettings()` through a renderer helper so the review step reflects the same defaults the settings flow persists.
3. Keep the page prop-driven: `OnboardingPage` receives review settings and renders summary labels plus visible back/complete actions, while `OnboardingApp` supplies defaults.
4. Limit this story to presentation only. No save IPC, readiness gating, or completion side effects yet.

## Boundaries

- No onboarding completion logic in this story.
- No validation or disabled-state gating for the complete action yet.
- Browser verification still requires a manual pass because no `dev-browser` skill/tooling is available in this environment.
