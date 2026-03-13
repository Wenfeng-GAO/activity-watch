import { existsSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { afterEach, describe, expect, it } from 'vitest';

import {
  completeOnboarding,
  loadOnboardingPermissionSnapshot,
  resolveRendererSurfaceFromHash,
} from '../../src/renderer/App.js';
import {
  createDefaultOnboardingModelConfig,
  createDefaultOnboardingReviewSettings,
  createDefaultOnboardingStep,
  getNextOnboardingStep,
} from '../../src/renderer/onboarding.js';
import { OnboardingPage } from '../../src/renderer/pages/OnboardingPage.js';
import {
  createOnboardingE2eHarness,
  type ActivityWatchOnboardingE2eHarness,
} from './helpers/onboarding-harness.js';

describe('onboarding workflow integration', () => {
  const harnesses: ActivityWatchOnboardingE2eHarness[] = [];

  afterEach(async () => {
    await Promise.all(harnesses.splice(0).map((harness) => harness.cleanup()));
  });

  it('covers first launch through onboarding completion against fixture mode', async () => {
    const harness = await createOnboardingE2eHarness({
      fixture: {},
      permissionSnapshot: {
        screenRecording: 'not-determined',
        notifications: 'denied',
      },
    });
    harnesses.push(harness);

    expect(harness.loadedFixture).toEqual({});
    expect(existsSync(harness.databasePath)).toBe(true);
    expect(resolveRendererSurfaceFromHash('#/onboarding/welcome')).toBe(
      'onboarding',
    );

    let currentStep = createDefaultOnboardingStep();

    const welcomeHtml = renderToStaticMarkup(
      createElement(OnboardingPage, {
        currentStep,
      }),
    );

    expect(welcomeHtml).toContain('Welcome to Activity Watch');
    expect(welcomeHtml).toContain('Next');

    currentStep = getNextOnboardingStep(currentStep);

    const blockedPermissionSnapshot = await loadOnboardingPermissionSnapshot(
      harness.api.onboarding,
    );
    const permissionsHtml = renderToStaticMarkup(
      createElement(OnboardingPage, {
        currentStep,
        permissionSnapshot: blockedPermissionSnapshot,
      }),
    );

    expect(permissionsHtml).toContain('Screen Recording');
    expect(permissionsHtml).toContain('Needs review');
    expect(permissionsHtml).toContain('Notifications');
    expect(permissionsHtml).toContain('Denied');

    currentStep = getNextOnboardingStep(currentStep);

    const modelConfig = {
      ...createDefaultOnboardingModelConfig(),
      modelBaseUrl: 'https://fixture.local/v1',
      visionModel: 'fixture-vision-model',
      summaryModel: 'fixture-summary-model',
      modelApiKey: 'sk-fixture-123',
    };
    const modelHtml = renderToStaticMarkup(
      createElement(OnboardingPage, {
        currentStep,
        modelConfig,
      }),
    );

    expect(modelHtml).toContain('Model Setup');
    expect(modelHtml).toContain('fixture.local/v1');
    expect(modelHtml).toContain('fixture-vision-model');
    expect(modelHtml).toContain('fixture-summary-model');

    harness.setPermissionSnapshot({
      screenRecording: 'granted',
      notifications: 'granted',
    });
    currentStep = getNextOnboardingStep(currentStep);

    const readyPermissionSnapshot = await loadOnboardingPermissionSnapshot(
      harness.api.onboarding,
    );
    const reviewSettings = createDefaultOnboardingReviewSettings();
    const reviewHtml = renderToStaticMarkup(
      createElement(OnboardingPage, {
        currentStep,
        permissionSnapshot: readyPermissionSnapshot,
        modelConfig,
        reviewSettings,
      }),
    );

    expect(reviewHtml).toContain('Review');
    expect(reviewHtml).toContain('Complete setup');
    expect(reviewHtml).not.toContain(
      'Complete the remaining onboarding requirements before finishing setup.',
    );
    expect(reviewHtml).not.toContain('disabled=""');

    await expect(
      completeOnboarding(harness.api.onboarding, modelConfig, reviewSettings),
    ).resolves.toBeUndefined();

    expect(harness.runtimeState.getState()).toEqual({ kind: 'running' });
    expect(harness.onboardingWindow.close).toHaveBeenCalledTimes(1);
    expect(harness.getStoredModelApiKey()).toBe('sk-fixture-123');
    await expect(harness.settingsService.load()).resolves.toEqual({
      settings: {
        ...reviewSettings,
        modelProvider: 'openai-compatible',
        modelBaseUrl: 'https://fixture.local/v1',
        visionModel: 'fixture-vision-model',
        summaryModel: 'fixture-summary-model',
      },
      hasModelApiKey: true,
    });
  });
});
