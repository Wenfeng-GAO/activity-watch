import type {
  ActivityWatchOnboardingPermissionStatus,
  ActivityWatchPermissionSnapshot,
} from '../shared/onboarding.js';
import type {
  ActivityWatchNeedsPermissionState,
  ActivityWatchRuntimePermission,
} from './runtime-state.js';

type ActivityWatchNativePermissionStatus =
  | ActivityWatchOnboardingPermissionStatus
  | 'restricted'
  | 'unknown';

type ActivityWatchPermissionStatusReader = () =>
  | ActivityWatchNativePermissionStatus
  | Promise<ActivityWatchNativePermissionStatus>;

export interface ActivityWatchPermissionChecker {
  check(): Promise<ActivityWatchPermissionSnapshot>;
}

export interface ActivityWatchPermissionCheckerDependencies {
  getScreenRecordingAccessStatus: ActivityWatchPermissionStatusReader;
  getNotificationPermissionStatus: ActivityWatchPermissionStatusReader;
}

export interface ActivityWatchNotificationPermissionRequester {
  request(): Promise<ActivityWatchOnboardingPermissionStatus>;
}

export interface ActivityWatchNotificationPermissionRequesterDependencies {
  requestNotificationPermission: () => void | Promise<void>;
  getNotificationPermissionStatus: ActivityWatchPermissionStatusReader;
}

export type ActivityWatchPermissionReadiness =
  | {
      status: 'ready';
      snapshot: ActivityWatchPermissionSnapshot;
    }
  | {
      status: 'blocked';
      snapshot: ActivityWatchPermissionSnapshot;
      runtimeState: ActivityWatchNeedsPermissionState;
    };

export interface ActivityWatchPermissionReadinessEvaluator {
  evaluate(): Promise<ActivityWatchPermissionReadiness>;
}

export interface ActivityWatchPermissionReadinessEvaluatorDependencies {
  permissionChecker: Pick<ActivityWatchPermissionChecker, 'check'>;
}

export function createActivityWatchPermissionChecker(
  dependencies: ActivityWatchPermissionCheckerDependencies,
): ActivityWatchPermissionChecker {
  return {
    async check() {
      const [screenRecording, notifications] = await Promise.all([
        dependencies.getScreenRecordingAccessStatus(),
        dependencies.getNotificationPermissionStatus(),
      ]);

      return {
        screenRecording: normalizePermissionStatus(screenRecording),
        notifications: normalizePermissionStatus(notifications),
      };
    },
  };
}

export function createActivityWatchPermissionReadinessEvaluator(
  dependencies: ActivityWatchPermissionReadinessEvaluatorDependencies,
): ActivityWatchPermissionReadinessEvaluator {
  return {
    async evaluate() {
      const snapshot = await dependencies.permissionChecker.check();
      const missingPermissions =
        getMissingRuntimePermissionsFromSnapshot(snapshot);

      if (missingPermissions.length === 0) {
        return {
          status: 'ready',
          snapshot,
        };
      }

      return {
        status: 'blocked',
        snapshot,
        runtimeState: {
          kind: 'needs_permission',
          missingPermissions,
        },
      };
    },
  };
}

export function createActivityWatchNotificationPermissionRequester(
  dependencies: ActivityWatchNotificationPermissionRequesterDependencies,
): ActivityWatchNotificationPermissionRequester {
  return {
    async request() {
      await dependencies.requestNotificationPermission();

      return normalizePermissionStatus(
        await dependencies.getNotificationPermissionStatus(),
      );
    },
  };
}

export function getMissingRuntimePermissionsFromSnapshot(
  snapshot: ActivityWatchPermissionSnapshot,
): ActivityWatchRuntimePermission[] {
  const missingPermissions: ActivityWatchRuntimePermission[] = [];

  if (snapshot.screenRecording !== 'granted') {
    missingPermissions.push('screen-recording');
  }

  if (snapshot.notifications !== 'granted') {
    missingPermissions.push('notifications');
  }

  return missingPermissions;
}

function normalizePermissionStatus(
  status: ActivityWatchNativePermissionStatus,
): ActivityWatchOnboardingPermissionStatus {
  switch (status) {
    case 'granted':
      return 'granted';
    case 'denied':
    case 'restricted':
      return 'denied';
    case 'not-determined':
    case 'unknown':
      return 'not-determined';
  }
}
