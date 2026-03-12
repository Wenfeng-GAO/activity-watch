import { describe, expect, it, vi } from 'vitest';

import { createElectronTrayParticipant } from '../../../src/main/electron-tray.js';

describe('native tray wiring', () => {
  it('creates one Electron Tray instance and applies the configured tooltip', async () => {
    const trayInstance = {
      destroy: vi.fn(),
      setToolTip: vi.fn(),
    };
    const createTray = vi.fn(() => trayInstance);
    const icon = Symbol('tray-icon');

    const tray = createElectronTrayParticipant({
      createTray,
      icon,
      tooltip: 'Focus Watch',
    });

    await tray.start();
    await tray.start();

    expect(createTray).toHaveBeenCalledOnce();
    expect(createTray).toHaveBeenCalledWith(icon);
    expect(trayInstance.setToolTip).toHaveBeenCalledOnce();
    expect(trayInstance.setToolTip).toHaveBeenCalledWith('Focus Watch');
    expect(tray.getTray()).toBe(trayInstance);
  });

  it('destroys the Electron Tray instance on stop and clears the cached tray reference', async () => {
    const trayInstance = {
      destroy: vi.fn(),
      setToolTip: vi.fn(),
    };
    const tray = createElectronTrayParticipant({
      createTray: vi.fn(() => trayInstance),
      icon: 'activity-watch-template.png',
    });

    await tray.start();
    await tray.stop();

    expect(trayInstance.destroy).toHaveBeenCalledOnce();
    expect(tray.getTray()).toBeUndefined();
  });
});
