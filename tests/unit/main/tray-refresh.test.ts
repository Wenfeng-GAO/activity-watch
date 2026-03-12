import { describe, expect, it, vi } from 'vitest';

import { createTrayRefreshHelper } from '../../../src/main/tray-refresh.js';
import type { ActivityWatchRuntimeState } from '../../../src/main/runtime-state.js';
import type { CreateTrayMenuModelOptions } from '../../../src/main/tray.js';

function createSnapshot(runtimeState: ActivityWatchRuntimeState) {
  return {
    runtimeState,
    nextCaptureLabel: 'Next capture at 09:10',
    todaySampleCount: 3,
    todayAnalyzedCount: 2,
  };
}

describe('tray refresh helper', () => {
  it('rebuilds menu content on the existing tray instance without creating a new tray', () => {
    const tray = {
      setContextMenu: vi.fn(),
    };
    const nativeTray = {
      getTray: vi.fn(() => tray),
    };
    const formatStateLabel = vi
      .fn<[ActivityWatchRuntimeState], string>()
      .mockReturnValueOnce('Running')
      .mockReturnValueOnce('Paused until 10:00');
    const firstMenuModel = [{ id: 'first-model' }];
    const secondMenuModel = [{ id: 'second-model' }];
    const createTrayMenuModel = vi
      .fn<[CreateTrayMenuModelOptions], typeof firstMenuModel>()
      .mockReturnValueOnce(firstMenuModel)
      .mockReturnValueOnce(secondMenuModel);
    const firstTemplate = [{ id: 'first-template' }];
    const secondTemplate = [{ id: 'second-template' }];
    const mapTrayMenuToTemplate = vi
      .fn<[typeof firstMenuModel], typeof firstTemplate>()
      .mockReturnValueOnce(firstTemplate)
      .mockReturnValueOnce(secondTemplate);
    const firstMenu = { id: 'first-menu' };
    const secondMenu = { id: 'second-menu' };
    const buildContextMenu = vi
      .fn<[typeof firstTemplate], typeof firstMenu>()
      .mockReturnValueOnce(firstMenu)
      .mockReturnValueOnce(secondMenu);

    const refreshTray = createTrayRefreshHelper({
      nativeTray,
      formatStateLabel,
      createTrayMenuModel,
      mapTrayMenuToTemplate,
      buildContextMenu,
    });

    const refreshedWhileRunning = refreshTray(createSnapshot({ kind: 'running' }));
    const pausedState = {
      kind: 'paused' as const,
      resumeAt: new Date('2026-03-12T10:00:00.000Z'),
    };
    const refreshedWhilePaused = refreshTray(createSnapshot(pausedState));

    expect(refreshedWhileRunning).toBe(true);
    expect(refreshedWhilePaused).toBe(true);
    expect(nativeTray.getTray).toHaveBeenCalledTimes(2);
    expect(formatStateLabel).toHaveBeenNthCalledWith(1, { kind: 'running' });
    expect(formatStateLabel).toHaveBeenNthCalledWith(2, pausedState);
    expect(createTrayMenuModel).toHaveBeenNthCalledWith(1, {
      stateLabel: 'Running',
      nextCaptureLabel: 'Next capture at 09:10',
      todaySampleCount: 3,
      todayAnalyzedCount: 2,
      handlers: undefined,
    });
    expect(createTrayMenuModel).toHaveBeenNthCalledWith(2, {
      stateLabel: 'Paused until 10:00',
      nextCaptureLabel: 'Next capture at 09:10',
      todaySampleCount: 3,
      todayAnalyzedCount: 2,
      handlers: undefined,
    });
    expect(mapTrayMenuToTemplate).toHaveBeenNthCalledWith(1, firstMenuModel);
    expect(mapTrayMenuToTemplate).toHaveBeenNthCalledWith(2, secondMenuModel);
    expect(buildContextMenu).toHaveBeenNthCalledWith(1, firstTemplate);
    expect(buildContextMenu).toHaveBeenNthCalledWith(2, secondTemplate);
    expect(tray.setContextMenu).toHaveBeenNthCalledWith(1, firstMenu);
    expect(tray.setContextMenu).toHaveBeenNthCalledWith(2, secondMenu);
  });

  it('skips refresh when the native tray instance has not been created yet', () => {
    const createTrayMenuModel = vi.fn();
    const refreshTray = createTrayRefreshHelper({
      nativeTray: {
        getTray: vi.fn(() => undefined),
      },
      formatStateLabel: vi.fn(() => 'Running'),
      createTrayMenuModel,
      mapTrayMenuToTemplate: vi.fn(),
      buildContextMenu: vi.fn(),
    });

    const refreshed = refreshTray(createSnapshot({ kind: 'running' }));

    expect(refreshed).toBe(false);
    expect(createTrayMenuModel).not.toHaveBeenCalled();
  });
});
