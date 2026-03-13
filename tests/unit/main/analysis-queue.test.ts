import { afterEach, describe, expect, it, vi } from 'vitest';

import { createActivitiesRepository } from '../../../src/lib/storage/activities-repository';
import { openDatabase } from '../../../src/lib/storage/db';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository';
import {
  createAnalysisQueueLoop,
  processPendingAnalyses,
} from '../../../src/main/analysis-queue';
import type { ScreenshotAnalysisProviderInput } from '../../../src/lib/analysis/provider';

describe('processPendingAnalyses', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];

  afterEach(() => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }
  });

  function createProviderInput(
    overrides: Partial<ScreenshotAnalysisProviderInput> = {},
  ): ScreenshotAnalysisProviderInput {
    return {
      system: 'Return JSON only.',
      user: 'Frontmost app: Code',
      screenshot: {
        path: '/tmp/screenshots/2026-03-12/sample-pending-1.png',
        mediaType: 'image/png',
        bytes: Buffer.from('sample-image'),
      },
      context: {
        capturedAt: '2026-03-12T09:00:00.000Z',
        frontmostApp: 'Code',
        windowTitle: 'activity-watch - analysis-queue.ts',
      },
      ...overrides,
    };
  }

  it('processes pending captured samples through provider, validation, normalization, and persistence', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-pending-1',
      capturedAt: '2026-03-12T09:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-pending-1.png',
      imageSha256: 'sample-sha-1',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch - analysis-queue.ts',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T09:00:01.000Z',
      updatedAt: '2026-03-12T09:00:01.000Z',
    });
    samplesRepository.insertSkippedSample({
      id: 'sample-skipped-1',
      capturedAt: '2026-03-12T09:10:00.000Z',
      frontmostApp: '1Password',
      windowTitle: 'Vault',
      captureSource: 'scheduler',
      skipReason: 'excluded-app',
      createdAt: '2026-03-12T09:10:01.000Z',
      updatedAt: '2026-03-12T09:10:01.000Z',
    });
    samplesRepository.insertCapturedSample({
      id: 'sample-success-1',
      capturedAt: '2026-03-12T09:20:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-success-1.png',
      imageSha256: 'sample-sha-2',
      frontmostApp: 'Terminal',
      windowTitle: 'npm test',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T09:20:01.000Z',
      updatedAt: '2026-03-12T09:20:01.000Z',
    });
    samplesRepository.update('sample-success-1', {
      analysisStatus: 'success',
      updatedAt: '2026-03-12T09:20:30.000Z',
    });

    const provider = {
      analyzeScreenshot: vi.fn(async () => ({
        provider: 'openai-compatible',
        model: 'gpt-4.1-mini',
        rawText: JSON.stringify({
          primary_activity: 'Coding',
          category: 'coding',
          secondary_activity: ' coding ',
          subject: ' activity-watch ',
          summary: ' Working   on the analysis queue worker. ',
          confidence: 0.87,
          evidence: ['VS Code is open', 'Terminal output', 'VS Code is open'],
        }),
      })),
    };
    const providerInput = createProviderInput();
    const buildProviderInput = vi.fn(async () => providerInput);

    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
        createActivityId: () => 'activity-processed-1',
        buildProviderInput,
      }),
    ).resolves.toEqual({
      processedSampleIds: ['sample-pending-1'],
    });

    expect(buildProviderInput).toHaveBeenCalledWith({
      screenshotPath: '/tmp/screenshots/2026-03-12/sample-pending-1.png',
      capturedAt: '2026-03-12T09:00:00.000Z',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch - analysis-queue.ts',
    });
    expect(provider.analyzeScreenshot).toHaveBeenCalledTimes(1);
    expect(provider.analyzeScreenshot).toHaveBeenCalledWith(providerInput);

    expect(activitiesRepository.listByDay('2026-03-12')).toEqual([
      {
        id: 'activity-processed-1',
        sampleId: 'sample-pending-1',
        capturedAt: '2026-03-12T09:00:00.000Z',
        primaryActivity: 'Coding',
        category: 'coding',
        secondaryActivity: null,
        subject: 'activity-watch',
        summary: 'Working on the analysis queue worker.',
        confidence: 0.87,
        evidence: ['VS Code is open', 'Terminal output'],
        rawModel: {
          primary_activity: 'Coding',
          category: 'coding',
          secondary_activity: ' coding ',
          subject: ' activity-watch ',
          summary: ' Working   on the analysis queue worker. ',
          confidence: 0.87,
          evidence: ['VS Code is open', 'Terminal output', 'VS Code is open'],
        },
        createdAt: expect.any(String),
      },
    ]);

    expect(samplesRepository.getById('sample-pending-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'success',
        analysisAttempts: 1,
        errorMessage: null,
      }),
    );
    expect(samplesRepository.getById('sample-skipped-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'pending',
      }),
    );
    expect(samplesRepository.getById('sample-success-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'success',
      }),
    );
  });

  it('retries failed analyses up to three attempts and then stops scheduling them', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-retry-1',
      capturedAt: '2026-03-12T11:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-12/sample-retry-1.png',
      imageSha256: 'retry-sha-1',
      frontmostApp: 'Code',
      windowTitle: 'retry.ts',
      captureSource: 'scheduler',
      createdAt: '2026-03-12T11:00:01.000Z',
      updatedAt: '2026-03-12T11:00:01.000Z',
    });

    const provider = {
      analyzeScreenshot: vi.fn(async () => {
        throw new Error('vision request timed out');
      }),
    };
    const buildProviderInput = vi.fn(async (input) =>
      createProviderInput({
        screenshot: {
          path: input.screenshotPath,
          mediaType: 'image/png',
          bytes: Buffer.from('retry-image'),
        },
        context: {
          capturedAt: input.capturedAt,
          frontmostApp: input.frontmostApp,
          windowTitle: input.windowTitle,
        },
      }),
    );
    let currentTime = '2026-03-12T11:00:10.000Z';

    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
        buildProviderInput,
        now: () => new Date(currentTime),
      }),
    ).resolves.toEqual({
      processedSampleIds: [],
    });
    expect(samplesRepository.getById('sample-retry-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'failed',
        analysisAttempts: 1,
        analysisLastFailedAt: '2026-03-12T11:00:10.000Z',
        analysisNextRetryAt: '2026-03-12T11:01:10.000Z',
        errorMessage: 'vision request timed out',
      }),
    );

    currentTime = '2026-03-12T11:00:30.000Z';
    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
        buildProviderInput,
        now: () => new Date(currentTime),
      }),
    ).resolves.toEqual({
      processedSampleIds: [],
    });
    expect(provider.analyzeScreenshot).toHaveBeenCalledTimes(1);

    currentTime = '2026-03-12T11:01:10.000Z';
    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
        buildProviderInput,
        now: () => new Date(currentTime),
      }),
    ).resolves.toEqual({
      processedSampleIds: [],
    });
    expect(samplesRepository.getById('sample-retry-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'failed',
        analysisAttempts: 2,
        analysisLastFailedAt: '2026-03-12T11:01:10.000Z',
        analysisNextRetryAt: '2026-03-12T11:06:10.000Z',
        errorMessage: 'vision request timed out',
      }),
    );

    currentTime = '2026-03-12T11:06:10.000Z';
    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
        buildProviderInput,
        now: () => new Date(currentTime),
      }),
    ).resolves.toEqual({
      processedSampleIds: [],
    });

    expect(provider.analyzeScreenshot).toHaveBeenCalledTimes(3);
    expect(activitiesRepository.listByDay('2026-03-12')).toEqual([]);
    expect(samplesRepository.getById('sample-retry-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'failed',
        analysisAttempts: 3,
        analysisLastFailedAt: '2026-03-12T11:06:10.000Z',
        analysisNextRetryAt: null,
        errorMessage: 'vision request timed out',
      }),
    );

    currentTime = '2026-03-12T11:20:00.000Z';
    await expect(
      processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
        buildProviderInput,
        now: () => new Date(currentTime),
      }),
    ).resolves.toEqual({
      processedSampleIds: [],
    });

    expect(provider.analyzeScreenshot).toHaveBeenCalledTimes(3);
  });
});

describe('createAnalysisQueueLoop', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];

  afterEach(() => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }
  });

  function createDeferred<T>() {
    let resolve!: (value: T | PromiseLike<T>) => void;
    const promise = new Promise<T>((nextResolve) => {
      resolve = nextResolve;
    });

    return { promise, resolve };
  }

  it('registers polling once and stops the active interval handle explicitly', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const stop = vi.fn();
    const startInterval = vi.fn(() => ({ stop }));
    const loop = createAnalysisQueueLoop({
      samplesRepository: createSamplesRepository(db),
      activitiesRepository: createActivitiesRepository(db),
      provider: {
        analyzeScreenshot: vi.fn(),
      },
      pollIntervalMs: 15_000,
      startInterval,
    });

    await loop.start();
    await loop.start();
    await loop.stop();
    await loop.stop();

    expect(startInterval).toHaveBeenCalledTimes(1);
    expect(startInterval).toHaveBeenCalledWith(expect.any(Function), 15_000);
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('polls pending analysis work through the existing queue processor', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-loop-1',
      capturedAt: '2026-03-13T01:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-13/sample-loop-1.png',
      imageSha256: 'loop-sha-1',
      frontmostApp: 'Code',
      windowTitle: 'analysis-loop.ts',
      captureSource: 'scheduler',
      createdAt: '2026-03-13T01:00:01.000Z',
      updatedAt: '2026-03-13T01:00:01.000Z',
    });

    let scheduledTick: (() => void | Promise<void>) | undefined;
    const providerInput: ScreenshotAnalysisProviderInput = {
      system: 'Return JSON only.',
      user: 'Frontmost app: Code',
      screenshot: {
        path: '/tmp/screenshots/2026-03-13/sample-loop-1.png',
        mediaType: 'image/png',
        bytes: Buffer.from('sample-loop'),
      },
      context: {
        capturedAt: '2026-03-13T01:00:00.000Z',
        frontmostApp: 'Code',
        windowTitle: 'analysis-loop.ts',
      },
    };
    const buildProviderInput = vi.fn(async () => providerInput);
    const provider = {
      analyzeScreenshot: vi.fn(async () => ({
        provider: 'openai-compatible',
        model: 'gpt-4.1-mini',
        rawText: JSON.stringify({
          primary_activity: 'Code review',
          category: 'coding',
          secondary_activity: null,
          subject: 'analysis queue loop',
          summary: 'Processing pending queue work on a polling interval.',
          confidence: 0.9,
          evidence: ['VS Code window'],
        }),
      })),
    };
    const loop = createAnalysisQueueLoop({
      samplesRepository,
      activitiesRepository,
      provider,
      createActivityId: () => 'activity-loop-1',
      buildProviderInput,
      pollIntervalMs: 30_000,
      startInterval: vi.fn((callback) => {
        scheduledTick = callback;
        return { stop: vi.fn() };
      }),
    });

    await loop.start();
    await scheduledTick?.();

    expect(buildProviderInput).toHaveBeenCalledWith({
      screenshotPath: '/tmp/screenshots/2026-03-13/sample-loop-1.png',
      capturedAt: '2026-03-13T01:00:00.000Z',
      frontmostApp: 'Code',
      windowTitle: 'analysis-loop.ts',
    });
    expect(provider.analyzeScreenshot).toHaveBeenCalledTimes(1);
    expect(activitiesRepository.listByDay('2026-03-13')).toEqual([
      expect.objectContaining({
        id: 'activity-loop-1',
        sampleId: 'sample-loop-1',
        category: 'coding',
      }),
    ]);
    expect(samplesRepository.getById('sample-loop-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'success',
        analysisAttempts: 1,
      }),
    );
  });

  it('skips overlapping ticks while an analysis run is still in flight', async () => {
    const db = openDatabase(':memory:');
    openDatabases.push(db);

    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);

    samplesRepository.insertCapturedSample({
      id: 'sample-overlap-1',
      capturedAt: '2026-03-13T02:00:00.000Z',
      imagePath: '/tmp/screenshots/2026-03-13/sample-overlap-1.png',
      imageSha256: 'overlap-sha-1',
      frontmostApp: 'Code',
      windowTitle: 'analysis-overlap.ts',
      captureSource: 'scheduler',
      createdAt: '2026-03-13T02:00:01.000Z',
      updatedAt: '2026-03-13T02:00:01.000Z',
    });

    let scheduledTick: (() => void | Promise<void>) | undefined;
    const providerDeferred = createDeferred<{
      provider: 'openai-compatible';
      model: string;
      rawText: string;
    }>();
    const provider = {
      analyzeScreenshot: vi.fn(async () => providerDeferred.promise),
    };
    const loop = createAnalysisQueueLoop({
      samplesRepository,
      activitiesRepository,
      provider,
      buildProviderInput: vi.fn(async () => ({
        system: 'Return JSON only.',
        user: 'Frontmost app: Code',
        screenshot: {
          path: '/tmp/screenshots/2026-03-13/sample-overlap-1.png',
          mediaType: 'image/png',
          bytes: Buffer.from('sample-overlap'),
        },
        context: {
          capturedAt: '2026-03-13T02:00:00.000Z',
          frontmostApp: 'Code',
          windowTitle: 'analysis-overlap.ts',
        },
      })),
      pollIntervalMs: 30_000,
      startInterval: vi.fn((callback) => {
        scheduledTick = callback;
        return { stop: vi.fn() };
      }),
    });

    await loop.start();

    const firstTick = scheduledTick?.();
    const secondTick = scheduledTick?.();
    await Promise.resolve();

    expect(provider.analyzeScreenshot).toHaveBeenCalledTimes(1);

    providerDeferred.resolve({
      provider: 'openai-compatible',
      model: 'gpt-4.1-mini',
      rawText: JSON.stringify({
        primary_activity: 'Coding',
        category: 'coding',
        secondary_activity: null,
        subject: 'analysis queue',
        summary: 'Avoid duplicate in-flight analysis work.',
        confidence: 0.82,
        evidence: ['One pending sample'],
      }),
    });

    await firstTick;
    await secondTick;

    expect(samplesRepository.getById('sample-overlap-1')).toEqual(
      expect.objectContaining({
        analysisStatus: 'success',
        analysisAttempts: 1,
      }),
    );
  });
});
