import { describe, expect, it } from 'vitest';

import { buildAppDataPaths } from '../../../src/lib/utils/paths';

describe('app data paths', () => {
  it('builds the standard directory layout under the app data root', () => {
    expect(
      buildAppDataPaths('/Users/test/Library/Application Support/activity-watch'),
    ).toEqual({
      appDataDir: '/Users/test/Library/Application Support/activity-watch',
      screenshotsDir:
        '/Users/test/Library/Application Support/activity-watch/screenshots',
      summariesDir:
        '/Users/test/Library/Application Support/activity-watch/summaries',
      logsDir: '/Users/test/Library/Application Support/activity-watch/logs',
    });
  });
});
