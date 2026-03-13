import { describe, expect, it } from 'vitest';

import { createTrayMenuModel } from '../../../src/main/tray';

describe('tray menu model', () => {
  it("builds status, actions, delete workflow, pause options, and quit entries with safe default handlers", () => {
    const menu = createTrayMenuModel({
      stateLabel: 'Running',
      nextCaptureLabel: 'Next capture at 09:10',
      todaySampleCount: 3,
      todayAnalyzedCount: 2,
    });

    expect(menu).toHaveLength(12);

    expect(menu[0]).toMatchObject({
      kind: 'label',
      id: 'status.state',
      label: 'Running',
    });
    expect(menu[1]).toMatchObject({
      kind: 'label',
      id: 'status.nextCapture',
      label: 'Next capture at 09:10',
    });
    expect(menu[2]).toMatchObject({
      kind: 'label',
      id: 'status.totals',
      label: "Today's samples: 3 | analyzed: 2",
    });
    expect(menu[3]).toMatchObject({ kind: 'separator', id: 'separator.status' });
    expect(menu[4]).toMatchObject({
      kind: 'action',
      id: 'action.captureNow',
      label: 'Capture Now',
    });
    expect(menu[5]).toMatchObject({
      kind: 'action',
      id: 'action.generateSummary',
      label: 'Generate Summary Now',
    });
    expect(menu[6]).toMatchObject({
      kind: 'action',
      id: 'action.deleteTodayData',
      label: "Delete Today's Data",
    });
    expect(menu[7]).toMatchObject({
      kind: 'action',
      id: 'action.openSummariesFolder',
      label: 'Open Summaries Folder',
    });
    expect(menu[8]).toMatchObject({
      kind: 'action',
      id: 'action.openDataDirectory',
      label: 'Open Data Directory',
    });
    expect(menu[9]).toMatchObject({
      kind: 'submenu',
      id: 'action.pause',
      label: 'Pause',
    });
    expect(menu[10]).toMatchObject({
      kind: 'action',
      id: 'action.resume',
      label: 'Resume',
    });
    expect(menu[11]).toMatchObject({
      kind: 'action',
      id: 'action.quit',
      label: 'Quit Activity Watch',
    });

    const pauseMenu = menu[9];

    if (pauseMenu.kind !== 'submenu') {
      throw new Error('expected pause submenu');
    }

    expect(pauseMenu.items).toEqual([
      expect.objectContaining({
        kind: 'action',
        id: 'pause.30Minutes',
        label: 'For 30 Minutes',
      }),
      expect.objectContaining({
        kind: 'action',
        id: 'pause.1Hour',
        label: 'For 1 Hour',
      }),
      expect.objectContaining({
        kind: 'action',
        id: 'pause.untilEndOfDay',
        label: 'Until End of Day',
      }),
    ]);

    for (const item of menu) {
      if (item.kind === 'action') {
        expect(() => item.onSelect()).not.toThrow();
      }
    }

    for (const item of pauseMenu.items) {
      expect(() => item.onSelect()).not.toThrow();
    }
  });
});
