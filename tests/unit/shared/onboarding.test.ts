import { describe, expect, it } from 'vitest';

import {
  ACTIVITY_WATCH_ONBOARDING_PERMISSION_STATUSES,
  ACTIVITY_WATCH_ONBOARDING_STEPS,
  type ActivityWatchOnboardingStep,
} from '../../../src/shared/onboarding.js';

describe('onboarding step model', () => {
  it('defines the approved onboarding steps in order', () => {
    const steps = [
      'welcome',
      'permissions',
      'model',
      'review',
    ] satisfies ActivityWatchOnboardingStep[];

    expect(ACTIVITY_WATCH_ONBOARDING_STEPS).toEqual(steps);
  });

  it('keeps the permission statuses alongside the shared onboarding metadata', () => {
    expect(ACTIVITY_WATCH_ONBOARDING_PERMISSION_STATUSES).toEqual([
      'not-determined',
      'granted',
      'denied',
    ]);
  });
});
