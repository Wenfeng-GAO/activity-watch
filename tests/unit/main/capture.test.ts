import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ActivityWatchCapturePipelineError,
  createMacOsCapturePipeline,
  createCapturedCaptureResult,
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
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(
      tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
    );
  });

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

  it('builds a persisted captured result that keeps the created image path', async () => {
    const workspaceDir = await mkdtemp(path.join(tmpdir(), 'aw-capture-'));
    tempDirs.push(workspaceDir);

    const imagePath = path.join(workspaceDir, 'capture.png');
    await writeFile(imagePath, 'captured-image-bytes');

    await expect(
      createCapturedCaptureResult(
        {
          capturedAt: new Date('2026-03-13T04:20:00.000Z'),
          captureSource: 'scheduler',
          imagePath,
        },
        {
          createSampleId: () => 'capture-captured-1',
          now: () => new Date('2026-03-13T04:20:05.000Z'),
        },
      ),
    ).resolves.toEqual({
      status: 'captured',
      id: 'capture-captured-1',
      capturedAt: '2026-03-13T04:20:00.000Z',
      imagePath,
      imageSha256: createHash('sha256')
        .update('captured-image-bytes')
        .digest('hex'),
      frontmostApp: null,
      windowTitle: null,
      captureSource: 'scheduler',
      createdAt: '2026-03-13T04:20:05.000Z',
      updatedAt: '2026-03-13T04:20:05.000Z',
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

  it('collects the frontmost app and attaches it to captured results', async () => {
    const collectFrontmostApp = vi.fn(async () => ({
      frontmostApp: 'Visual Studio Code',
    }));
    const collectWindowTitle = vi.fn(async () => ({
      windowTitle: 'activity-watch',
    }));
    const writeScreenshotFile = vi.fn(async () => '/tmp/capture-1.png');
    const createCapturedResult = vi.fn(async (input) => ({
      status: 'captured' as const,
      id: 'capture-collected-app-1',
      capturedAt: input.capturedAt.toISOString(),
      imagePath: input.imagePath,
      imageSha256: 'sha-capture-1',
      frontmostApp: input.frontmostApp ?? null,
      windowTitle: input.windowTitle ?? null,
      captureSource: input.captureSource,
      createdAt: '2026-03-13T05:00:01.000Z',
      updatedAt: '2026-03-13T05:00:01.000Z',
    }));

    const pipeline = createMacOsCapturePipeline({
      screenshotsDir: '/tmp/screenshots',
      excludedApps: [],
      collectFrontmostApp,
      collectWindowTitle,
      writeScreenshotFile,
      createCapturedResult,
    });

    await expect(
      pipeline.run({
        captureSource: 'scheduler',
        requestedAt: new Date('2026-03-13T05:00:00.000Z'),
      }),
    ).resolves.toEqual({
      status: 'captured',
      id: 'capture-collected-app-1',
      capturedAt: '2026-03-13T05:00:00.000Z',
      imagePath: '/tmp/capture-1.png',
      imageSha256: 'sha-capture-1',
      frontmostApp: 'Visual Studio Code',
      windowTitle: 'activity-watch',
      captureSource: 'scheduler',
      createdAt: '2026-03-13T05:00:01.000Z',
      updatedAt: '2026-03-13T05:00:01.000Z',
    });

    expect(collectFrontmostApp).toHaveBeenCalledTimes(1);
    expect(collectWindowTitle).toHaveBeenCalledTimes(1);
    expect(writeScreenshotFile).toHaveBeenCalledWith({
      screenshotsDir: '/tmp/screenshots',
      capturedAt: new Date('2026-03-13T05:00:00.000Z'),
    });
    expect(createCapturedResult).toHaveBeenCalledWith({
      capturedAt: new Date('2026-03-13T05:00:00.000Z'),
      captureSource: 'scheduler',
      imagePath: '/tmp/capture-1.png',
      frontmostApp: 'Visual Studio Code',
      windowTitle: 'activity-watch',
    });
  });

  it('falls back to a null frontmost app when app collection fails', async () => {
    const collectFrontmostApp = vi.fn(async () => {
      throw new Error('osascript failed');
    });
    const createCapturedResult = vi.fn(async (input) => ({
      status: 'captured' as const,
      id: 'capture-collected-app-2',
      capturedAt: input.capturedAt.toISOString(),
      imagePath: input.imagePath,
      imageSha256: 'sha-capture-2',
      frontmostApp: input.frontmostApp ?? null,
      windowTitle: input.windowTitle ?? null,
      captureSource: input.captureSource,
      createdAt: '2026-03-13T05:05:01.000Z',
      updatedAt: '2026-03-13T05:05:01.000Z',
    }));

    const pipeline = createMacOsCapturePipeline({
      screenshotsDir: '/tmp/screenshots',
      collectFrontmostApp,
      collectWindowTitle: vi.fn(async () => ({
        windowTitle: 'Preview',
      })),
      writeScreenshotFile: vi.fn(async () => '/tmp/capture-2.png'),
      createCapturedResult,
    });

    await expect(
      pipeline.run({
        captureSource: 'manual',
        requestedAt: new Date('2026-03-13T05:05:00.000Z'),
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'captured',
        frontmostApp: null,
        captureSource: 'manual',
      }),
    );

    expect(createCapturedResult).toHaveBeenCalledWith({
      capturedAt: new Date('2026-03-13T05:05:00.000Z'),
      captureSource: 'manual',
      imagePath: '/tmp/capture-2.png',
      frontmostApp: null,
      windowTitle: 'Preview',
    });
  });

  it('falls back to a null window title when title collection fails', async () => {
    const collectWindowTitle = vi.fn(async () => {
      throw new Error('window title unavailable');
    });
    const createCapturedResult = vi.fn(async (input) => ({
      status: 'captured' as const,
      id: 'capture-collected-app-3',
      capturedAt: input.capturedAt.toISOString(),
      imagePath: input.imagePath,
      imageSha256: 'sha-capture-3',
      frontmostApp: input.frontmostApp ?? null,
      windowTitle: input.windowTitle ?? null,
      captureSource: input.captureSource,
      createdAt: '2026-03-13T05:10:01.000Z',
      updatedAt: '2026-03-13T05:10:01.000Z',
    }));

    const pipeline = createMacOsCapturePipeline({
      screenshotsDir: '/tmp/screenshots',
      collectFrontmostApp: vi.fn(async () => ({
        frontmostApp: 'Safari',
      })),
      collectWindowTitle,
      writeScreenshotFile: vi.fn(async () => '/tmp/capture-3.png'),
      createCapturedResult,
    });

    await expect(
      pipeline.run({
        captureSource: 'manual',
        requestedAt: new Date('2026-03-13T05:10:00.000Z'),
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'captured',
        frontmostApp: 'Safari',
        windowTitle: null,
        captureSource: 'manual',
      }),
    );

    expect(collectWindowTitle).toHaveBeenCalledTimes(1);
    expect(createCapturedResult).toHaveBeenCalledWith({
      capturedAt: new Date('2026-03-13T05:10:00.000Z'),
      captureSource: 'manual',
      imagePath: '/tmp/capture-3.png',
      frontmostApp: 'Safari',
      windowTitle: null,
    });
  });
});
