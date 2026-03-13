import { describe, expect, it, vi } from 'vitest';

import { createOnboardingIpcParticipant } from '../../../src/main/onboarding-ipc.js';
import { ONBOARDING_IPC_CHANNELS } from '../../../src/shared/ipc.js';

describe('onboarding IPC wiring', () => {
  it('registers the permission-check handler and delegates to the shared permission checker', async () => {
    const snapshot = {
      screenRecording: 'granted',
      notifications: 'not-determined',
    } as const;
    const ipcMain = {
      handle: vi.fn(),
      removeHandler: vi.fn(),
    };
    const permissionChecker = {
      check: vi.fn(async () => snapshot),
    };
    const onboardingIpc = createOnboardingIpcParticipant({
      ipcMain,
      permissionChecker,
      notificationPermissionRequester: {
        request: vi.fn(),
      },
    });

    await onboardingIpc.start();

    expect(ipcMain.handle).toHaveBeenCalledTimes(2);
    expect(ipcMain.handle).toHaveBeenCalledWith(
      ONBOARDING_IPC_CHANNELS.checkPermissions,
      expect.any(Function),
    );

    const checkPermissionsHandler = ipcMain.handle.mock.calls[0]?.[1];

    if (typeof checkPermissionsHandler !== 'function') {
      throw new Error('expected onboarding permission handler');
    }

    await expect(checkPermissionsHandler()).resolves.toEqual(snapshot);
    expect(permissionChecker.check).toHaveBeenCalledTimes(1);
  });

  it('registers the notification-permission request handler and delegates to the requester', async () => {
    const ipcMain = {
      handle: vi.fn(),
      removeHandler: vi.fn(),
    };
    const notificationPermissionRequester = {
      request: vi.fn(async () => 'granted' as const),
    };
    const onboardingIpc = createOnboardingIpcParticipant({
      ipcMain,
      permissionChecker: {
        check: vi.fn(),
      },
      notificationPermissionRequester,
    });

    await onboardingIpc.start();

    expect(ipcMain.handle).toHaveBeenCalledWith(
      ONBOARDING_IPC_CHANNELS.requestNotificationPermission,
      expect.any(Function),
    );

    const requestHandler = ipcMain.handle.mock.calls[1]?.[1];

    if (typeof requestHandler !== 'function') {
      throw new Error('expected onboarding notification permission handler');
    }

    await expect(requestHandler()).resolves.toBe('granted');
    expect(notificationPermissionRequester.request).toHaveBeenCalledTimes(1);
  });

  it('registers onboarding permission wiring only once and removes the handler on stop', async () => {
    const ipcMain = {
      handle: vi.fn(),
      removeHandler: vi.fn(),
    };
    const onboardingIpc = createOnboardingIpcParticipant({
      ipcMain,
      permissionChecker: {
        check: vi.fn(),
      },
      notificationPermissionRequester: {
        request: vi.fn(),
      },
    });

    await onboardingIpc.start();
    await onboardingIpc.start();
    await onboardingIpc.stop();

    expect(ipcMain.handle).toHaveBeenCalledTimes(2);
    expect(ipcMain.removeHandler).toHaveBeenCalledTimes(2);
    expect(ipcMain.removeHandler).toHaveBeenCalledWith(
      ONBOARDING_IPC_CHANNELS.checkPermissions,
    );
    expect(ipcMain.removeHandler).toHaveBeenCalledWith(
      ONBOARDING_IPC_CHANNELS.requestNotificationPermission,
    );
  });
});
