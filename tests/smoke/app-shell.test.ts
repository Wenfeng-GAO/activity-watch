import { describe, expect, it } from 'vitest';
import { buildAppShellConfig } from '../../src/main/index';

describe('app shell config', () => {
  it('exposes the tray-first app identity', () => {
    expect(buildAppShellConfig()).toEqual({
      appName: 'Activity Watch',
    });
  });
});
