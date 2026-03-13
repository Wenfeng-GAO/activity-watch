import { describe, expect, it, vi } from 'vitest';

import { ACTION_IPC_CHANNELS } from '../../../src/shared/ipc.js';
import {
  createRuntimeActionsIpcParticipant,
} from '../../../src/main/runtime-actions-ipc.js';

describe('runtime actions IPC wiring', () => {
  it('registers capture, summary, pause, and resume handlers that delegate to shared runtime actions', async () => {
    const ipcMain = {
      handle: vi.fn(),
      removeHandler: vi.fn(),
    };
    const actions = {
      captureNow: vi.fn(async () => {}),
      generateSummary: vi.fn(async () => {}),
      pause: vi.fn(async () => {}),
      resume: vi.fn(async () => {}),
    };
    const runtimeActionsIpc = createRuntimeActionsIpcParticipant({
      ipcMain,
      actions,
    });

    await runtimeActionsIpc.start();

    expect(ipcMain.handle).toHaveBeenCalledTimes(4);
    expect(ipcMain.handle).toHaveBeenNthCalledWith(
      1,
      ACTION_IPC_CHANNELS.captureNow,
      expect.any(Function),
    );
    expect(ipcMain.handle).toHaveBeenNthCalledWith(
      2,
      ACTION_IPC_CHANNELS.generateSummary,
      expect.any(Function),
    );
    expect(ipcMain.handle).toHaveBeenNthCalledWith(
      3,
      ACTION_IPC_CHANNELS.pause,
      expect.any(Function),
    );
    expect(ipcMain.handle).toHaveBeenNthCalledWith(
      4,
      ACTION_IPC_CHANNELS.resume,
      expect.any(Function),
    );

    const captureHandler = ipcMain.handle.mock.calls[0]?.[1];
    const generateSummaryHandler = ipcMain.handle.mock.calls[1]?.[1];
    const pauseHandler = ipcMain.handle.mock.calls[2]?.[1];
    const resumeHandler = ipcMain.handle.mock.calls[3]?.[1];

    if (
      typeof captureHandler !== 'function' ||
      typeof generateSummaryHandler !== 'function' ||
      typeof pauseHandler !== 'function' ||
      typeof resumeHandler !== 'function'
    ) {
      throw new Error('expected runtime action IPC handlers');
    }

    await expect(captureHandler()).resolves.toEqual(undefined);
    await expect(generateSummaryHandler()).resolves.toEqual(undefined);
    await expect(
      pauseHandler(undefined, { mode: 'until-end-of-day' }),
    ).resolves.toEqual(undefined);
    await expect(resumeHandler()).resolves.toEqual(undefined);

    expect(actions.captureNow).toHaveBeenCalledTimes(1);
    expect(actions.generateSummary).toHaveBeenCalledTimes(1);
    expect(actions.pause).toHaveBeenCalledWith('until-end-of-day');
    expect(actions.resume).toHaveBeenCalledTimes(1);
  });

  it('registers runtime action handlers only once and removes them on stop', async () => {
    const ipcMain = {
      handle: vi.fn(),
      removeHandler: vi.fn(),
    };
    const runtimeActionsIpc = createRuntimeActionsIpcParticipant({
      ipcMain,
      actions: {
        captureNow: vi.fn(),
        generateSummary: vi.fn(),
        pause: vi.fn(),
        resume: vi.fn(),
      },
    });

    await runtimeActionsIpc.start();
    await runtimeActionsIpc.start();
    await runtimeActionsIpc.stop();

    expect(ipcMain.handle).toHaveBeenCalledTimes(4);
    expect(ipcMain.removeHandler).toHaveBeenCalledTimes(4);
    expect(ipcMain.removeHandler).toHaveBeenNthCalledWith(
      1,
      ACTION_IPC_CHANNELS.captureNow,
    );
    expect(ipcMain.removeHandler).toHaveBeenNthCalledWith(
      2,
      ACTION_IPC_CHANNELS.generateSummary,
    );
    expect(ipcMain.removeHandler).toHaveBeenNthCalledWith(
      3,
      ACTION_IPC_CHANNELS.pause,
    );
    expect(ipcMain.removeHandler).toHaveBeenNthCalledWith(
      4,
      ACTION_IPC_CHANNELS.resume,
    );
  });
});
