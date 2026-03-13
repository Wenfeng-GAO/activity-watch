import {
  ACTIVITY_WATCH_ONBOARDING_STEPS,
  type ActivityWatchOnboardingStep,
} from '../shared/onboarding.js';

export type ActivityWatchOnboardingNavigationAction =
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'go-to'; step: ActivityWatchOnboardingStep };

export function createDefaultOnboardingStep(): ActivityWatchOnboardingStep {
  return ACTIVITY_WATCH_ONBOARDING_STEPS[0];
}

export function getNextOnboardingStep(
  currentStep: ActivityWatchOnboardingStep,
): ActivityWatchOnboardingStep {
  return getStepAtOffset(currentStep, 1);
}

export function getPreviousOnboardingStep(
  currentStep: ActivityWatchOnboardingStep,
): ActivityWatchOnboardingStep {
  return getStepAtOffset(currentStep, -1);
}

export function reduceOnboardingStep(
  currentStep: ActivityWatchOnboardingStep,
  action: ActivityWatchOnboardingNavigationAction,
): ActivityWatchOnboardingStep {
  switch (action.type) {
    case 'next':
      return getNextOnboardingStep(currentStep);
    case 'previous':
      return getPreviousOnboardingStep(currentStep);
    case 'go-to':
      return action.step;
  }
}

function getStepAtOffset(
  currentStep: ActivityWatchOnboardingStep,
  offset: -1 | 1,
): ActivityWatchOnboardingStep {
  const currentIndex = ACTIVITY_WATCH_ONBOARDING_STEPS.indexOf(currentStep);
  const nextIndex = Math.min(
    ACTIVITY_WATCH_ONBOARDING_STEPS.length - 1,
    Math.max(0, currentIndex + offset),
  );

  return ACTIVITY_WATCH_ONBOARDING_STEPS[nextIndex];
}
