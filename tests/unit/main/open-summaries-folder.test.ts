import { describe, expect, it, vi } from 'vitest';

import { createOpenSummariesFolderAction } from '../../../src/main/index.js';
import type { TrayActionItem } from '../../../src/main/tray.js';
import { createTrayMenuModel } from '../../../src/main/tray.js';

describe('open summaries folder action', () => {
  it('lets the tray Open Summaries Folder action use the shared main-process opener', async () => {
    const openPath = vi.fn(async () => '');
    const openSummariesFolder = createOpenSummariesFolderAction({
      summariesDir: '/tmp/activity-watch/summaries',
      openPath,
    });
    const trayMenu = createTrayMenuModel({
      stateLabel: 'Running',
      nextCaptureLabel: 'Next capture at 21:35',
      todaySampleCount: 1,
      todayAnalyzedCount: 1,
      handlers: {
        openSummariesFolder: () => openSummariesFolder.openSummariesFolder(),
      },
    });

    const openSummariesFolderItem = trayMenu.find(
      (item): item is TrayActionItem => item.id === 'action.openSummariesFolder',
    );

    if (!openSummariesFolderItem) {
      throw new Error('expected Open Summaries Folder tray action');
    }

    await expect(openSummariesFolderItem.onSelect()).resolves.toEqual({
      summariesDir: '/tmp/activity-watch/summaries',
    });
    expect(openPath).toHaveBeenCalledWith('/tmp/activity-watch/summaries');
  });

  it('throws an actionable error when Finder cannot open the summaries directory', async () => {
    const openSummariesFolder = createOpenSummariesFolderAction({
      summariesDir: '/tmp/activity-watch/summaries',
      openPath: vi.fn(async () => 'The application cannot be opened.'),
    });

    await expect(openSummariesFolder.openSummariesFolder()).rejects.toThrow(
      'Failed to open summaries folder: The application cannot be opened.',
    );
  });
});
