import { describe, expect, it } from 'vitest';

import {
  createDefaultOnboardingReviewSettings,
  createDefaultOnboardingStep,
  getOnboardingCompletionReadiness,
  getNextOnboardingStep,
  getPreviousOnboardingStep,
  reduceOnboardingStep,
} from '../../../src/renderer/onboarding.js';

describe('renderer onboarding navigation', () => {
  it('starts from the first shared onboarding step', () => {
    expect(createDefaultOnboardingStep()).toBe('welcome');
  });

  it('seeds onboarding review defaults with the built-in excluded apps list', () => {
    expect(createDefaultOnboardingReviewSettings()).toMatchObject({
      excludedApps: [
        '1Password',
        'Messages',
        'Keychain Access',
        'System Settings',
      ],
    });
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

  it('blocks onboarding completion until permissions and model config are ready', () => {
    expect(
      getOnboardingCompletionReadiness(
        {
          screenRecording: 'granted',
          notifications: 'denied',
        },
        {
          modelBaseUrl: '',
          visionModel: 'gpt-4.1-mini',
          summaryModel: '',
          modelApiKey: '',
        },
      ),
    ).toEqual({
      status: 'blocked',
      missingPermissions: ['notifications'],
      missingModelFields: ['modelBaseUrl', 'summaryModel', 'modelApiKey'],
    });
  });

  it('marks onboarding completion as ready once permissions and model config are satisfied', () => {
    expect(
      getOnboardingCompletionReadiness(
        {
          screenRecording: 'granted',
          notifications: 'granted',
        },
        {
          modelBaseUrl: 'https://api.openai.com/v1',
          visionModel: 'gpt-4.1-mini',
          summaryModel: 'o4-mini',
          modelApiKey: 'sk-live-123',
        },
      ),
    ).toEqual({
      status: 'ready',
      missingPermissions: [],
      missingModelFields: [],
    });
  });
});
