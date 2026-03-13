import { describe, expect, it, vi } from 'vitest';

import {
  ActivityWatchCapturePipelineError,
  createSkippedCaptureResult,
  runManualCapturePipeline,
  runScheduledCapturePipeline,
  shouldSkipCapture,
} from '../../../src/main/capture';

describe('capture guard', () => {
  it('returns a paused skip result when the current time is before pause expiration', () => {
    const result = shouldSkipCapture({
      now: new Date('2026-03-12T09:00:00.000Z'),
      pauseUntil: new Date('2026-03-12T09:30:00.000Z'),
      frontmostApp: 'Finder',
      excludedApps: [],
    });

    expect(result).toEqual({ skip: true, reason: 'paused' });
  });

  it('returns an excluded-app skip result when the frontmost app is blocked', () => {
    const result = shouldSkipCapture({
      now: new Date('2026-03-12T09:00:00.000Z'),
      pauseUntil: null,
      frontmostApp: 'system settings',
      excludedApps: ['1Password', 'System Settings'],
    });

    expect(result).toEqual({ skip: true, reason: 'excluded-app' });
  });

  it('allows capture when the pause has expired and the app is not excluded', () => {
    const result = shouldSkipCapture({
      now: new Date('2026-03-12T09:30:00.000Z'),
      pauseUntil: new Date('2026-03-12T09:30:00.000Z'),
      frontmostApp: 'Finder',
      excludedApps: ['1Password'],
    });

    expect(result).toEqual({ skip: false });
  });
});

describe('capture pipeline contract', () => {
  it('builds a persisted skipped result with generated metadata', () => {
    expect(
      createSkippedCaptureResult(
        {
          capturedAt: new Date('2026-03-13T04:15:00.000Z'),
          captureSource: 'scheduler',
          skipReason: 'needs-permission',
          frontmostApp: 'System Settings',
          windowTitle: 'Privacy & Security',
        },
        {
          createSampleId: () => 'capture-skipped-1',
          now: () => new Date('2026-03-13T04:15:05.000Z'),
        },
      ),
    ).toEqual({
      status: 'skipped',
      id: 'capture-skipped-1',
      capturedAt: '2026-03-13T04:15:00.000Z',
      frontmostApp: 'System Settings',
      windowTitle: 'Privacy & Security',
      captureSource: 'scheduler',
      skipReason: 'needs-permission',
      createdAt: '2026-03-13T04:15:05.000Z',
      updatedAt: '2026-03-13T04:15:05.000Z',
    });
  });

  it('runs scheduled capture through the shared pipeline contract', async () => {
    const result = {
      status: 'captured',
      id: 'capture-scheduled-1',
      capturedAt: '2026-03-13T04:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-13/capture-scheduled-1.png',
      imageSha256: 'sha-scheduled-1',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch',
      captureSource: 'scheduler',
      createdAt: '2026-03-13T04:00:01.000Z',
      updatedAt: '2026-03-13T04:00:01.000Z',
    } as const;
    const run = vi.fn(async () => result);

    await expect(
      runScheduledCapturePipeline({
        pipeline: { run },
        now: () => new Date('2026-03-13T04:00:00.000Z'),
      }),
    ).resolves.toEqual(result);

    expect(run).toHaveBeenCalledWith({
      captureSource: 'scheduler',
      requestedAt: new Date('2026-03-13T04:00:00.000Z'),
    });
  });

  it('runs manual capture through the same shared pipeline contract', async () => {
    const result = {
      status: 'skipped',
      id: 'capture-manual-1',
      capturedAt: '2026-03-13T04:05:00.000Z',
      frontmostApp: '1Password',
      windowTitle: 'Vault',
      captureSource: 'manual',
      skipReason: 'excluded-app',
      createdAt: '2026-03-13T04:05:01.000Z',
      updatedAt: '2026-03-13T04:05:01.000Z',
    } as const;
    const run = vi.fn(async () => result);

    await expect(
      runManualCapturePipeline({
        pipeline: { run },
        now: () => new Date('2026-03-13T04:05:00.000Z'),
      }),
    ).resolves.toEqual(result);

    expect(run).toHaveBeenCalledWith({
      captureSource: 'manual',
      requestedAt: new Date('2026-03-13T04:05:00.000Z'),
    });
  });

  it('wraps pipeline failures in an explicit capture pipeline error type', async () => {
    const cause = new Error('screencapture failed');

    await expect(
      runManualCapturePipeline({
        pipeline: {
          run: vi.fn(async () => {
            throw cause;
          }),
        },
        now: () => new Date('2026-03-13T04:10:00.000Z'),
      }),
    ).rejects.toEqual(
      new ActivityWatchCapturePipelineError(
        {
          captureSource: 'manual',
          requestedAt: new Date('2026-03-13T04:10:00.000Z'),
        },
        { cause },
      ),
    );
  });
});
