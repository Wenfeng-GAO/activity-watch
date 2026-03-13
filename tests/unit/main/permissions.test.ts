import { describe, expect, it } from 'vitest';

import {
  createActivityWatchPermissionChecker,
  createActivityWatchPermissionReadinessEvaluator,
  createActivityWatchNotificationPermissionRequester,
} from '../../../src/main/permissions.js';

describe('activity watch permission checker', () => {
  it('normalizes screen recording and notification statuses into the shared onboarding snapshot', async () => {
    const checker = createActivityWatchPermissionChecker({
      getScreenRecordingAccessStatus: () => 'restricted',
      getNotificationPermissionStatus: () => 'unknown',
    });

    await expect(checker.check()).resolves.toEqual({
      screenRecording: 'denied',
      notifications: 'not-determined',
    });
  });

  it('maps missing permissions into runtime readiness state', async () => {
    const permissionChecker = createActivityWatchPermissionChecker({
      getScreenRecordingAccessStatus: () => 'granted',
      getNotificationPermissionStatus: () => 'denied',
    });
    const readinessEvaluator = createActivityWatchPermissionReadinessEvaluator({
      permissionChecker,
    });

    await expect(readinessEvaluator.evaluate()).resolves.toEqual({
      status: 'blocked',
      snapshot: {
        screenRecording: 'granted',
        notifications: 'denied',
      },
      runtimeState: {
        kind: 'needs_permission',
        missingPermissions: ['notifications'],
      },
    });
  });

  it('marks runtime permission readiness as ready when both tracked permissions are granted', async () => {
    const permissionChecker = createActivityWatchPermissionChecker({
      getScreenRecordingAccessStatus: () => 'granted',
      getNotificationPermissionStatus: () => 'granted',
    });
    const readinessEvaluator = createActivityWatchPermissionReadinessEvaluator({
      permissionChecker,
    });

    await expect(readinessEvaluator.evaluate()).resolves.toEqual({
      status: 'ready',
      snapshot: {
        screenRecording: 'granted',
        notifications: 'granted',
      },
    });
  });

  it('requests notification permission and returns the updated normalized status', async () => {
    let notificationStatus: 'not-determined' | 'granted' = 'not-determined';
    const requester = createActivityWatchNotificationPermissionRequester({
      requestNotificationPermission: async () => {
        notificationStatus = 'granted';
      },
      getNotificationPermissionStatus: () => notificationStatus,
    });

    await expect(requester.request()).resolves.toBe('granted');
  });
});
