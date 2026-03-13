import { describe, expect, it, vi } from 'vitest';

import { createTrayMenuModel } from '../../../src/main/tray.js';
import { mapTrayMenuToElectronMenuTemplate } from '../../../src/main/electron-menu.js';

describe('tray menu to Electron menu mapping', () => {
  it('maps labels, separators, actions, and nested pause submenu into Electron menu item templates', () => {
    const captureNow = vi.fn();
    const generateSummary = vi.fn();
    const deleteTodayData = vi.fn();
    const openSummariesFolder = vi.fn();
    const openDataDirectory = vi.fn();
    const pause30Minutes = vi.fn();
    const pause1Hour = vi.fn();
    const pauseUntilEndOfDay = vi.fn();
    const resume = vi.fn();
    const quit = vi.fn();

    const trayMenu = createTrayMenuModel({
      stateLabel: 'Running',
      nextCaptureLabel: 'Next capture at 09:10',
      todaySampleCount: 3,
      todayAnalyzedCount: 2,
      handlers: {
        captureNow,
        generateSummary,
        deleteTodayData,
        openSummariesFolder,
        openDataDirectory,
        pause30Minutes,
        pause1Hour,
        pauseUntilEndOfDay,
        resume,
        quit,
      },
    });

    const template = mapTrayMenuToElectronMenuTemplate(trayMenu);

    expect(template).toHaveLength(12);
    expect(template[0]).toMatchObject({
      id: 'status.state',
      label: 'Running',
      enabled: false,
      type: 'normal',
    });
    expect(template[1]).toMatchObject({
      id: 'status.nextCapture',
      label: 'Next capture at 09:10',
      enabled: false,
      type: 'normal',
    });
    expect(template[2]).toMatchObject({
      id: 'status.totals',
      label: "Today's samples: 3 | analyzed: 2",
      enabled: false,
      type: 'normal',
    });
    expect(template[3]).toMatchObject({
      id: 'separator.status',
      type: 'separator',
    });
    expect(template[4]).toMatchObject({
      id: 'action.captureNow',
      label: 'Capture Now',
      type: 'normal',
    });
    expect(template[5]).toMatchObject({
      id: 'action.generateSummary',
      label: 'Generate Summary Now',
      type: 'normal',
    });
    expect(template[6]).toMatchObject({
      id: 'action.deleteTodayData',
      label: "Delete Today's Data",
      type: 'normal',
    });
    expect(template[7]).toMatchObject({
      id: 'action.openSummariesFolder',
      label: 'Open Summaries Folder',
      type: 'normal',
    });
    expect(template[8]).toMatchObject({
      id: 'action.openDataDirectory',
      label: 'Open Data Directory',
      type: 'normal',
    });
    expect(template[10]).toMatchObject({
      id: 'action.resume',
      label: 'Resume',
      type: 'normal',
    });
    expect(template[11]).toMatchObject({
      id: 'action.quit',
      label: 'Quit Activity Watch',
      type: 'normal',
    });

    expect(template[9]).toMatchObject({
      id: 'action.pause',
      label: 'Pause',
      type: 'submenu',
    });

    const pauseMenu = template[9];

    if (!pauseMenu || !('submenu' in pauseMenu) || !Array.isArray(pauseMenu.submenu)) {
      throw new Error('expected pause submenu');
    }

    expect(pauseMenu.submenu).toEqual([
      expect.objectContaining({
        id: 'pause.30Minutes',
        label: 'For 30 Minutes',
        type: 'normal',
      }),
      expect.objectContaining({
        id: 'pause.1Hour',
        label: 'For 1 Hour',
        type: 'normal',
      }),
      expect.objectContaining({
        id: 'pause.untilEndOfDay',
        label: 'Until End of Day',
        type: 'normal',
      }),
    ]);

    template[4]?.click?.({} as never, {} as never, {} as never);
    template[5]?.click?.({} as never, {} as never, {} as never);
    template[6]?.click?.({} as never, {} as never, {} as never);
    template[7]?.click?.({} as never, {} as never, {} as never);
    template[8]?.click?.({} as never, {} as never, {} as never);
    pauseMenu.submenu[0]?.click?.({} as never, {} as never, {} as never);
    pauseMenu.submenu[1]?.click?.({} as never, {} as never, {} as never);
    pauseMenu.submenu[2]?.click?.({} as never, {} as never, {} as never);
    template[10]?.click?.({} as never, {} as never, {} as never);
    template[11]?.click?.({} as never, {} as never, {} as never);

    expect(captureNow).toHaveBeenCalledOnce();
    expect(generateSummary).toHaveBeenCalledOnce();
    expect(deleteTodayData).toHaveBeenCalledOnce();
    expect(openSummariesFolder).toHaveBeenCalledOnce();
    expect(openDataDirectory).toHaveBeenCalledOnce();
    expect(pause30Minutes).toHaveBeenCalledOnce();
    expect(pause1Hour).toHaveBeenCalledOnce();
    expect(pauseUntilEndOfDay).toHaveBeenCalledOnce();
    expect(resume).toHaveBeenCalledOnce();
    expect(quit).toHaveBeenCalledOnce();
  });
});
