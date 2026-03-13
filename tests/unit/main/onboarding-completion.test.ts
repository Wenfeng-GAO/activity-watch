import { describe, expect, it, vi } from 'vitest';

import { createActivityWatchOnboardingCompletionAction } from '../../../src/main/onboarding-completion.js';

describe('activity watch onboarding completion action', () => {
  it('persists accepted settings, switches runtime state to running, and closes onboarding', async () => {
    const input = createCompletionInput();
    const settingsService = {
      save: vi.fn(async () => ({
        settings: input.settings,
        hasModelApiKey: true,
      })),
    };
    const runtimeState = {
      setState: vi.fn(),
    };
    const onboardingWindow = {
      close: vi.fn(),
    };
    const completionAction = createActivityWatchOnboardingCompletionAction({
      settingsService,
      permissionChecker: {
        check: vi.fn(async () => ({
          screenRecording: 'granted',
          notifications: 'granted',
        })),
      },
      runtimeState,
      onboardingWindowController: {
        getWindow: vi.fn(() => onboardingWindow),
      },
    });

    await expect(completionAction.complete(input)).resolves.toBeUndefined();

    expect(settingsService.save).toHaveBeenCalledWith(input);
    expect(runtimeState.setState).toHaveBeenCalledWith({ kind: 'running' });
    expect(onboardingWindow.close).toHaveBeenCalledTimes(1);
  });

  it('keeps the app out of running state when permissions are still blocked', async () => {
    const input = createCompletionInput();
    const settingsService = {
      save: vi.fn(),
    };
    const runtimeState = {
      setState: vi.fn(),
    };
    const onboardingWindow = {
      close: vi.fn(),
    };
    const completionAction = createActivityWatchOnboardingCompletionAction({
      settingsService,
      permissionChecker: {
        check: vi.fn(async () => ({
          screenRecording: 'granted',
          notifications: 'denied',
        })),
      },
      runtimeState,
      onboardingWindowController: {
        getWindow: vi.fn(() => onboardingWindow),
      },
    });

    await expect(completionAction.complete(input)).rejects.toThrow(
      'Onboarding completion requirements are not satisfied.',
    );

    expect(settingsService.save).not.toHaveBeenCalled();
    expect(runtimeState.setState).toHaveBeenCalledWith({
      kind: 'needs_permission',
      missingPermissions: ['notifications'],
    });
    expect(onboardingWindow.close).not.toHaveBeenCalled();
  });
});

function createCompletionInput() {
  return {
    settings: {
      captureIntervalMinutes: 5,
      screenshotRetentionDays: 7,
      summaryGenerateTime: '21:30',
      excludedApps: ['1Password'],
      modelProvider: 'openai-compatible' as const,
      modelBaseUrl: 'https://api.openai.com/v1',
      visionModel: 'gpt-4.1-mini',
      summaryModel: 'o4-mini',
      launchAtLogin: true,
    },
    modelApiKey: 'sk-live-123',
  };
}
