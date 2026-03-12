import { describe, expect, it, vi } from 'vitest';

import { createElectronSecondInstanceHandler } from '../../../src/main/second-instance.js';

describe('second instance event wiring', () => {
  it('registers Electron second-instance events and reveals the existing app surface', async () => {
    const electronApp = {
      on: vi.fn(),
      off: vi.fn(),
    };
    const revealExistingSurface = vi.fn(async () => {});

    const secondInstance = createElectronSecondInstanceHandler({
      electronApp,
    });

    await secondInstance.register(revealExistingSurface);

    expect(electronApp.on).toHaveBeenCalledWith(
      'second-instance',
      expect.any(Function),
    );

    const eventHandler = electronApp.on.mock.calls[0]?.[1];

    if (typeof eventHandler !== 'function') {
      throw new Error('expected second-instance event handler');
    }

    await eventHandler();

    expect(revealExistingSurface).toHaveBeenCalledOnce();

    await secondInstance.unregister();

    expect(electronApp.off).toHaveBeenCalledWith('second-instance', eventHandler);
  });
});
