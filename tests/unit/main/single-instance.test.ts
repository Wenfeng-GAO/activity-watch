import { describe, expect, it, vi } from 'vitest';

import { createElectronSingleInstanceLock } from '../../../src/main/single-instance.js';

describe('single instance lock wiring', () => {
  it('requests the Electron single-instance lock', () => {
    const electronApp = {
      requestSingleInstanceLock: vi.fn(() => true),
      quit: vi.fn(),
    };

    const singleInstance = createElectronSingleInstanceLock({
      electronApp,
    });

    expect(singleInstance.acquire()).toBe(true);
    expect(electronApp.requestSingleInstanceLock).toHaveBeenCalledOnce();
    expect(electronApp.quit).not.toHaveBeenCalled();
  });

  it('quits the Electron app when startup is aborted after losing the lock', async () => {
    const electronApp = {
      requestSingleInstanceLock: vi.fn(() => false),
      quit: vi.fn(),
    };

    const singleInstance = createElectronSingleInstanceLock({
      electronApp,
    });

    expect(singleInstance.acquire()).toBe(false);

    await singleInstance.abort();

    expect(electronApp.quit).toHaveBeenCalledOnce();
  });
});
