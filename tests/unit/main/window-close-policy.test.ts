import { describe, expect, it, vi } from 'vitest';

import { createElectronWindowClosePolicy } from '../../../src/main/window-close-policy.js';

describe('window close policy', () => {
  it('keeps the app alive when the last window closes outside an explicit quit', async () => {
    const electronApp = {
      off: vi.fn(),
      on: vi.fn(),
    };
    const policy = createElectronWindowClosePolicy({
      electronApp,
      platform: 'darwin',
    });

    await policy.register();

    expect(electronApp.on).toHaveBeenCalledWith(
      'window-all-closed',
      expect.any(Function),
    );
    expect(electronApp.on).toHaveBeenCalledWith('before-quit', expect.any(Function));

    const windowAllClosedHandler = electronApp.on.mock.calls.find(
      ([eventName]) => eventName === 'window-all-closed',
    )?.[1];

    if (typeof windowAllClosedHandler !== 'function') {
      throw new Error('expected window-all-closed event handler');
    }

    const event = { preventDefault: vi.fn() };
    await windowAllClosedHandler(event);

    expect(event.preventDefault).toHaveBeenCalledOnce();

    await policy.unregister();

    expect(electronApp.off).toHaveBeenCalledWith(
      'window-all-closed',
      windowAllClosedHandler,
    );
  });

  it('allows Electron to quit cleanly after an explicit quit starts', async () => {
    const electronApp = {
      off: vi.fn(),
      on: vi.fn(),
    };
    const policy = createElectronWindowClosePolicy({
      electronApp,
      platform: 'darwin',
    });

    await policy.register();

    const beforeQuitHandler = electronApp.on.mock.calls.find(
      ([eventName]) => eventName === 'before-quit',
    )?.[1];
    const windowAllClosedHandler = electronApp.on.mock.calls.find(
      ([eventName]) => eventName === 'window-all-closed',
    )?.[1];

    if (
      typeof beforeQuitHandler !== 'function' ||
      typeof windowAllClosedHandler !== 'function'
    ) {
      throw new Error('expected quit lifecycle handlers');
    }

    await beforeQuitHandler();
    const event = { preventDefault: vi.fn() };
    await windowAllClosedHandler(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});
