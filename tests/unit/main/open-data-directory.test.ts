import { describe, expect, it, vi } from 'vitest';

import { createOpenDataDirectoryAction } from '../../../src/main/index.js';
import type { TrayActionItem } from '../../../src/main/tray.js';
import { createTrayMenuModel } from '../../../src/main/tray.js';

describe('open data directory action', () => {
  it('lets the tray Open Data Directory action use the shared main-process opener', async () => {
    const openPath = vi.fn(async () => '');
    const openDataDirectory = createOpenDataDirectoryAction({
      appDataDir: '/tmp/activity-watch',
      openPath,
    });
    const trayMenu = createTrayMenuModel({
      stateLabel: 'Running',
      nextCaptureLabel: 'Next capture at 21:35',
      todaySampleCount: 1,
      todayAnalyzedCount: 1,
      handlers: {
        openDataDirectory: () => openDataDirectory.openDataDirectory(),
      },
    });

    const openDataDirectoryItem = trayMenu.find(
      (item): item is TrayActionItem => item.id === 'action.openDataDirectory',
    );

    if (!openDataDirectoryItem) {
      throw new Error('expected Open Data Directory tray action');
    }

    await expect(openDataDirectoryItem.onSelect()).resolves.toEqual({
      appDataDir: '/tmp/activity-watch',
    });
    expect(openPath).toHaveBeenCalledWith('/tmp/activity-watch');
  });

  it('throws an actionable error when Finder cannot open the app data directory', async () => {
    const openDataDirectory = createOpenDataDirectoryAction({
      appDataDir: '/tmp/activity-watch',
      openPath: vi.fn(async () => 'The application cannot be opened.'),
    });

    await expect(openDataDirectory.openDataDirectory()).rejects.toThrow(
      'Failed to open app data directory: The application cannot be opened.',
    );
  });
});
