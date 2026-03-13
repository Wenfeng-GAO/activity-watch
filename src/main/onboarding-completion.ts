import {
  getOnboardingCompletionReadiness,
  type ActivityWatchOnboardingCompletionInput,
} from '../shared/onboarding.js';
import type { ActivityWatchPermissionChecker } from './permissions.js';
import type { ActivityWatchRuntimeStateController } from './runtime-state-controller.js';
import type { ActivityWatchSettingsService } from './settings-service.js';
import type { ActivityWatchOnboardingWindowReuseController } from './onboarding-window.js';

export interface ActivityWatchOnboardingCompletionAction {
  complete(input: ActivityWatchOnboardingCompletionInput): Promise<void>;
}

export interface ActivityWatchOnboardingCompletionActionDependencies {
  settingsService: Pick<ActivityWatchSettingsService, 'save'>;
  permissionChecker: Pick<ActivityWatchPermissionChecker, 'check'>;
  runtimeState: Pick<ActivityWatchRuntimeStateController, 'setState'>;
  onboardingWindowController: Pick<
    ActivityWatchOnboardingWindowReuseController,
    'getWindow'
  >;
}

export function createActivityWatchOnboardingCompletionAction(
  dependencies: ActivityWatchOnboardingCompletionActionDependencies,
): ActivityWatchOnboardingCompletionAction {
  return {
    async complete(input) {
      const permissionSnapshot = await dependencies.permissionChecker.check();
      const readiness = getOnboardingCompletionReadiness(permissionSnapshot, {
        modelBaseUrl: input.settings.modelBaseUrl,
        visionModel: input.settings.visionModel,
        summaryModel: input.settings.summaryModel,
        modelApiKey: input.modelApiKey ?? '',
      });

      if (readiness.status === 'blocked') {
        dependencies.runtimeState.setState(
          toBlockedRuntimeState(readiness.missingPermissions),
        );
        throw new Error('Onboarding completion requirements are not satisfied.');
      }

      await dependencies.settingsService.save(input);
      dependencies.runtimeState.setState({ kind: 'running' });
      dependencies.onboardingWindowController.getWindow()?.close();
    },
  };
}

function toBlockedRuntimeState(
  missingPermissions: Array<'screenRecording' | 'notifications'>,
) {
  return {
    kind: 'needs_permission' as const,
    missingPermissions: missingPermissions.map((permission) =>
      permission === 'screenRecording' ? 'screen-recording' : 'notifications',
    ),
  };
}
