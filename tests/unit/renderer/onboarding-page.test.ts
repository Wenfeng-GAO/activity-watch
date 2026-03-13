import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import {
  completeOnboarding,
  loadOnboardingPermissionSnapshot,
  resolveRendererSurfaceFromHash,
} from '../../../src/renderer/App';
import { OnboardingPage } from '../../../src/renderer/pages/OnboardingPage';

describe('onboarding welcome page', () => {
  it('routes onboarding hashes to the onboarding surface', () => {
    expect(resolveRendererSurfaceFromHash('')).toBe('settings');
    expect(resolveRendererSurfaceFromHash('#/onboarding')).toBe('onboarding');
    expect(resolveRendererSurfaceFromHash('#/onboarding/welcome')).toBe(
      'onboarding',
    );
  });

  it('renders the welcome step guidance and visible next action', () => {
    const html = renderToStaticMarkup(
      createElement(OnboardingPage, {
        currentStep: 'welcome',
      }),
    );

    expect(html).toContain('Welcome to Activity Watch');
    expect(html).toContain('Screenshots');
    expect(html).toContain('Cloud Analysis');
    expect(html).toContain('Local Retention');
    expect(html).toContain('Excluded Apps');
    expect(html).toContain('Screen captures stay on your Mac');
    expect(html).toContain('Only the model request payload is sent to your configured provider');
    expect(html).toContain('Next');
  });

  it('renders permission statuses and a visible recheck action on the permissions step', () => {
    const html = renderToStaticMarkup(
      createElement(OnboardingPage, {
        currentStep: 'permissions',
        permissionSnapshot: {
          screenRecording: 'granted',
          notifications: 'denied',
        },
      }),
    );

    expect(html).toContain('Screen Recording');
    expect(html).toContain('Granted');
    expect(html).toContain('Notifications');
    expect(html).toContain('Denied');
    expect(html).toContain('Recheck permissions');
    expect(html).toContain('Continue to model setup');
  });

  it('renders model configuration fields with visible validation states', () => {
    const html = renderToStaticMarkup(
      createElement(OnboardingPage, {
        currentStep: 'model',
        modelConfig: {
          modelBaseUrl: '',
          visionModel: 'gpt-4.1-mini',
          summaryModel: '',
          modelApiKey: '',
        },
      }),
    );

    expect(html).toContain('Model Setup');
    expect(html).toContain('Base URL');
    expect(html).toContain('Vision Model');
    expect(html).toContain('Summary Model');
    expect(html).toContain('API Key');
    expect(html).toContain('Base URL is required.');
    expect(html).toContain('Vision Model looks ready.');
    expect(html).toContain('Summary Model is required.');
    expect(html).toContain('API Key is required.');
    expect(html).toContain('aria-invalid="true"');
  });

  it('renders the defaults review step with a visible complete action', () => {
    const html = renderToStaticMarkup(
      createElement(OnboardingPage, {
        currentStep: 'review',
        permissionSnapshot: {
          screenRecording: 'granted',
          notifications: 'granted',
        },
        modelConfig: {
          modelBaseUrl: 'https://api.openai.com/v1',
          visionModel: 'gpt-4.1-mini',
          summaryModel: 'o4-mini',
          modelApiKey: 'sk-live-123',
        },
        reviewSettings: {
          captureIntervalMinutes: 10,
          summaryGenerateTime: '21:30',
          screenshotRetentionDays: 7,
          excludedApps: ['1Password', 'Messages'],
          launchAtLogin: false,
        },
      }),
    );

    expect(html).toContain('Review');
    expect(html).toContain('Capture interval');
    expect(html).toContain('Every 10 minutes');
    expect(html).toContain('Daily summary time');
    expect(html).toContain('21:30');
    expect(html).toContain('Screenshot retention');
    expect(html).toContain('Keep for 7 days');
    expect(html).toContain('Excluded apps');
    expect(html).toContain('1Password, Messages');
    expect(html).toContain('Launch at login');
    expect(html).toContain('Off');
    expect(html).toContain('Back');
    expect(html).toContain('Complete setup');
    expect(html).not.toContain('disabled=""');
  });

  it('disables onboarding completion on the review step until readiness requirements are met', () => {
    const html = renderToStaticMarkup(
      createElement(OnboardingPage, {
        currentStep: 'review',
        permissionSnapshot: {
          screenRecording: 'not-determined',
          notifications: 'denied',
        },
        modelConfig: {
          modelBaseUrl: '',
          visionModel: 'gpt-4.1-mini',
          summaryModel: '',
          modelApiKey: '',
        },
      }),
    );

    expect(html).toContain('Complete the remaining onboarding requirements before finishing setup.');
    expect(html).toContain('Permissions needed: Screen Recording, Notifications');
    expect(html).toContain('Model setup needed: Base URL, Summary Model, API Key');
    expect(html).toContain('Complete setup');
    expect(html).toContain('disabled=""');
  });

  it('loads onboarding permissions through the preload onboarding facade', async () => {
    const permissionSnapshot = {
      screenRecording: 'granted',
      notifications: 'denied',
    } as const;
    const onboardingApi = {
      checkPermissions: vi.fn(async () => permissionSnapshot),
    };

    await expect(loadOnboardingPermissionSnapshot(onboardingApi)).resolves.toEqual(
      permissionSnapshot,
    );
    expect(onboardingApi.checkPermissions).toHaveBeenCalledTimes(1);
  });

  it('sends the reviewed onboarding settings through the preload completion facade', async () => {
    const onboardingApi = {
      checkPermissions: vi.fn(),
      complete: vi.fn(async () => undefined),
    };
    const modelConfig = {
      modelBaseUrl: 'https://models.example.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'o4-mini',
      modelApiKey: 'sk-live-123',
    };
    const reviewSettings = {
      captureIntervalMinutes: 15,
      summaryGenerateTime: '22:15',
      screenshotRetentionDays: 3,
      excludedApps: ['1Password', 'Messages'],
      launchAtLogin: true,
    };

    await expect(
      completeOnboarding(onboardingApi, modelConfig, reviewSettings),
    ).resolves.toBeUndefined();

    expect(onboardingApi.complete).toHaveBeenCalledWith({
      settings: {
        captureIntervalMinutes: 15,
        screenshotRetentionDays: 3,
        summaryGenerateTime: '22:15',
        excludedApps: ['1Password', 'Messages'],
        modelProvider: 'openai-compatible',
        modelBaseUrl: 'https://models.example.com/v1',
        visionModel: 'gpt-4.1-mini',
        summaryModel: 'o4-mini',
        launchAtLogin: true,
      },
      modelApiKey: 'sk-live-123',
    });
  });
});
