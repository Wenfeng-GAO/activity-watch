import type { ActivityWatchBootstrapParticipant } from './bootstrap.js';
import type { ActivityWatchRuntimeStateController } from './runtime-state-controller.js';
import type {
  ActivityWatchModelConfigKey,
  ActivityWatchRuntimeDegradedReason,
  ActivityWatchRuntimePermission,
  ActivityWatchRuntimeState,
} from './runtime-state.js';
import type {
  ActivityWatchTrayRefreshHelper,
  ActivityWatchTraySnapshot,
} from './tray-refresh.js';

const PERMISSION_LABELS: Record<ActivityWatchRuntimePermission, string> = {
  'screen-recording': 'Screen Recording',
  accessibility: 'Accessibility',
  notifications: 'Notifications',
};

const MODEL_CONFIG_LABELS: Record<ActivityWatchModelConfigKey, string> = {
  model_provider: 'Provider',
  model_base_url: 'Base URL',
  vision_model: 'Vision model',
  summary_model: 'Summary model',
  model_api_key: 'API key',
};

const DEGRADED_REASON_LABELS: Record<ActivityWatchRuntimeDegradedReason, string> = {
  'analysis-backlog': 'Analysis backlog',
  'analysis-failures': 'Analysis failures',
  'capture-failures': 'Capture failures',
  'summary-failures': 'Summary failures',
};

export type ActivityWatchTrayLiveSnapshot = Omit<
  ActivityWatchTraySnapshot,
  'runtimeState'
>;

export interface ActivityWatchTrayRuntimeStateParticipant
  extends ActivityWatchBootstrapParticipant {
  refreshCurrentState(): boolean;
}

export interface ActivityWatchTrayRuntimeStateParticipantDependencies {
  runtimeState: ActivityWatchRuntimeStateController;
  refreshTray: ActivityWatchTrayRefreshHelper;
  getSnapshot: () => ActivityWatchTrayLiveSnapshot;
}

export function formatActivityWatchTrayStateLabel(
  runtimeState: ActivityWatchRuntimeState,
): string {
  switch (runtimeState.kind) {
    case 'onboarding':
      return 'Setup required';
    case 'needs_permission':
      return `Permissions needed: ${runtimeState.missingPermissions
        .map((permission) => PERMISSION_LABELS[permission])
        .join(', ')}`;
    case 'needs_model_config':
      return `Model config needed: ${runtimeState.missingKeys
        .map((key) => MODEL_CONFIG_LABELS[key])
        .join(', ')}`;
    case 'running':
      return 'Running';
    case 'paused':
      return `Paused until ${runtimeState.resumeAt
        .toISOString()
        .slice(11, 16)} UTC`;
    case 'degraded':
      return `Degraded: ${DEGRADED_REASON_LABELS[runtimeState.reason]}`;
  }
}

export function createRuntimeStateTrayRefreshParticipant(
  dependencies: ActivityWatchTrayRuntimeStateParticipantDependencies,
): ActivityWatchTrayRuntimeStateParticipant {
  let unsubscribe: (() => void) | undefined;

  const refreshCurrentState = () =>
    dependencies.refreshTray({
      runtimeState: dependencies.runtimeState.getState(),
      ...dependencies.getSnapshot(),
    });

  return {
    start() {
      if (unsubscribe) {
        return;
      }

      refreshCurrentState();
      unsubscribe = dependencies.runtimeState.subscribe((runtimeState) => {
        dependencies.refreshTray({
          runtimeState,
          ...dependencies.getSnapshot(),
        });
      });
    },
    stop() {
      unsubscribe?.();
      unsubscribe = undefined;
    },
    refreshCurrentState,
  };
}
