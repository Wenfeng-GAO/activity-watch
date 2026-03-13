import { describe, expect, it } from 'vitest';

import {
  createDefaultOnboardingStep,
  getNextOnboardingStep,
  getPreviousOnboardingStep,
  reduceOnboardingStep,
} from '../../../src/renderer/onboarding.js';

describe('renderer onboarding navigation', () => {
  it('starts from the first shared onboarding step', () => {
    expect(createDefaultOnboardingStep()).toBe('welcome');
  });

  it('moves forward and backward using the shared step order', () => {
    expect(getNextOnboardingStep('welcome')).toBe('permissions');
    expect(getPreviousOnboardingStep('model')).toBe('permissions');
  });

  it('clamps renderer navigation at the start and end of the shared flow', () => {
    expect(getPreviousOnboardingStep('welcome')).toBe('welcome');
    expect(getNextOnboardingStep('review')).toBe('review');
  });

  it('supports reducer-style next, previous, and direct step transitions', () => {
    expect(reduceOnboardingStep('welcome', { type: 'next' })).toBe(
      'permissions',
    );
    expect(reduceOnboardingStep('review', { type: 'previous' })).toBe('model');
    expect(reduceOnboardingStep('permissions', { type: 'go-to', step: 'review' })).toBe(
      'review',
    );
  });
});
