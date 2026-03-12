import { describe, expect, it } from 'vitest';

import {
  buildScreenshotDayDir,
  buildScreenshotFileName,
  buildScreenshotFilePath,
} from '../../../src/lib/utils/paths';

describe('screenshot paths', () => {
  it('builds a day-based screenshot directory from the capture timestamp', () => {
    expect(
      buildScreenshotDayDir(
        '/tmp/activity-watch/screenshots',
        new Date('2026-03-12T09:15:30.456Z'),
      ),
    ).toBe('/tmp/activity-watch/screenshots/2026-03-12');
  });

  it('builds a deterministic screenshot file path under the day directory', () => {
    expect(
      buildScreenshotFilePath(
        '/tmp/activity-watch/screenshots',
        new Date('2026-03-12T09:15:30.456Z'),
      ),
    ).toBe('/tmp/activity-watch/screenshots/2026-03-12/2026-03-12T09-15-30.456Z.png');
  });

  it('builds a filename-safe screenshot name from the capture timestamp', () => {
    expect(buildScreenshotFileName(new Date('2026-03-12T09:15:30.456Z'))).toBe(
      '2026-03-12T09-15-30.456Z.png',
    );
  });

  it('normalizes trailing separators on the screenshots root', () => {
    expect(
      buildScreenshotFilePath(
        '/tmp/activity-watch/screenshots/',
        new Date('2026-03-12T09:15:30.456Z'),
      ),
    ).toBe('/tmp/activity-watch/screenshots/2026-03-12/2026-03-12T09-15-30.456Z.png');
  });
});
