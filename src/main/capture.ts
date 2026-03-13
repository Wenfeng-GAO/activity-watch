import { randomUUID } from 'node:crypto';

import type {
  CreateCapturedSampleInput,
  CreateSkippedSampleInput,
  SamplesRepository,
} from '../lib/storage/samples-repository.js';
import { collectFrontmostAppName, collectWindowTitle } from './context.js';
import { isExcludedApp } from './excluded-app-matcher.js';
import {
  createScreenshotSha256,
  writeTimestampedScreenshotFile,
  type WriteTimestampedScreenshotFileInput,
} from './screenshot.js';

export type CaptureSkipReason =
  | 'paused'
  | 'excluded-app'
  | 'needs-permission';
export type ActivityWatchCaptureSource = 'manual' | 'scheduler';

export type CaptureDecision =
  | {
      skip: true;
      reason: CaptureSkipReason;
    }
  | {
      skip: false;
    };

export type ShouldSkipCaptureInput = {
  now: Date;
  pauseUntil: Date | null;
  frontmostApp: string | null;
  excludedApps: string[];
};

export type PersistedCapturedResult = CreateCapturedSampleInput & {
  status: 'captured';
};

export type PersistedSkippedResult = CreateSkippedSampleInput & {
  status: 'skipped';
};

export type PersistedCaptureResult =
  | PersistedCapturedResult
  | PersistedSkippedResult;

export type ActivityWatchCapturePipelineInput = {
  captureSource: ActivityWatchCaptureSource;
  requestedAt: Date;
};

export type CreateSkippedCaptureResultInput = {
  capturedAt: Date;
  captureSource: ActivityWatchCaptureSource;
  skipReason: CaptureSkipReason;
  frontmostApp?: string | null;
  windowTitle?: string | null;
};

export type CreateCapturedCaptureResultInput = {
  capturedAt: Date;
  captureSource: ActivityWatchCaptureSource;
  imagePath: string;
  frontmostApp?: string | null;
  windowTitle?: string | null;
};

export interface CreateSkippedCaptureResultDependencies {
  createSampleId?: () => string;
  now?: () => Date;
}

export interface CreateCapturedCaptureResultDependencies {
  createSampleId?: () => string;
  now?: () => Date;
  createImageSha256?: (imagePath: string) => Promise<string>;
}

export type ActivityWatchCapturePipelineResult = PersistedCaptureResult;

export interface ActivityWatchCapturePipeline {
  run(
    input: ActivityWatchCapturePipelineInput,
  ):
    | ActivityWatchCapturePipelineResult
    | Promise<ActivityWatchCapturePipelineResult>;
}

export interface RunCapturePipelineDependencies {
  pipeline: Pick<ActivityWatchCapturePipeline, 'run'>;
  now?: () => Date;
}

export type FrontmostAppCollector = () =>
  | {
      frontmostApp: string | null;
    }
  | Promise<{
      frontmostApp: string | null;
    }>;

export type WindowTitleCollector = () =>
  | {
      windowTitle: string | null;
    }
  | Promise<{
      windowTitle: string | null;
    }>;

export type CaptureScreenshotWriter = (
  input: WriteTimestampedScreenshotFileInput,
) => Promise<string>;

export interface CreateMacOsCapturePipelineDependencies {
  screenshotsDir: string;
  excludedApps?: string[];
  getPauseUntil?: () => Date | null;
  collectFrontmostApp?: FrontmostAppCollector;
  collectWindowTitle?: WindowTitleCollector;
  writeScreenshotFile?: CaptureScreenshotWriter;
  createSkippedResult?: typeof createSkippedCaptureResult;
  createCapturedResult?: typeof createCapturedCaptureResult;
}

export class ActivityWatchCapturePipelineError extends Error {
  readonly code = 'capture-pipeline-failed';

  constructor(
    readonly input: ActivityWatchCapturePipelineInput,
    options: { cause: unknown },
  ) {
    super(
      `Capture pipeline failed for ${input.captureSource} capture at ${input.requestedAt.toISOString()}`,
      options,
    );
    this.name = 'ActivityWatchCapturePipelineError';
  }
}

export function shouldSkipCapture(
  input: ShouldSkipCaptureInput,
): CaptureDecision {
  if (input.pauseUntil !== null && input.now < input.pauseUntil) {
    return { skip: true, reason: 'paused' };
  }

  if (
    isExcludedApp({
      frontmostApp: input.frontmostApp,
      excludedApps: input.excludedApps,
    })
  ) {
    return { skip: true, reason: 'excluded-app' };
  }

  return { skip: false };
}

export function persistCaptureResult(
  repository: SamplesRepository,
  result: PersistedCaptureResult,
): void {
  if (result.status === 'captured') {
    repository.insertCapturedSample(result);
    return;
  }

  repository.insertSkippedSample(result);
}

export function createSkippedCaptureResult(
  input: CreateSkippedCaptureResultInput,
  dependencies: CreateSkippedCaptureResultDependencies = {},
): PersistedSkippedResult {
  const createSampleId = dependencies.createSampleId ?? randomUUID;
  const createdAt = (dependencies.now ?? (() => new Date()))().toISOString();

  return {
    status: 'skipped',
    id: createSampleId(),
    capturedAt: input.capturedAt.toISOString(),
    frontmostApp: input.frontmostApp ?? null,
    windowTitle: input.windowTitle ?? null,
    captureSource: input.captureSource,
    skipReason: input.skipReason,
    createdAt,
    updatedAt: createdAt,
  };
}

export async function createCapturedCaptureResult(
  input: CreateCapturedCaptureResultInput,
  dependencies: CreateCapturedCaptureResultDependencies = {},
): Promise<PersistedCapturedResult> {
  const createSampleId = dependencies.createSampleId ?? randomUUID;
  const createdAt = (dependencies.now ?? (() => new Date()))().toISOString();
  const createImageSha256 =
    dependencies.createImageSha256 ?? createScreenshotSha256;

  return {
    status: 'captured',
    id: createSampleId(),
    capturedAt: input.capturedAt.toISOString(),
    imagePath: input.imagePath,
    imageSha256: await createImageSha256(input.imagePath),
    frontmostApp: input.frontmostApp ?? null,
    windowTitle: input.windowTitle ?? null,
    captureSource: input.captureSource,
    createdAt,
    updatedAt: createdAt,
  };
}

export async function runScheduledCapturePipeline(
  dependencies: RunCapturePipelineDependencies,
): Promise<ActivityWatchCapturePipelineResult> {
  return runCapturePipeline(dependencies, 'scheduler');
}

export async function runManualCapturePipeline(
  dependencies: RunCapturePipelineDependencies,
): Promise<ActivityWatchCapturePipelineResult> {
  return runCapturePipeline(dependencies, 'manual');
}

export function createMacOsCapturePipeline(
  dependencies: CreateMacOsCapturePipelineDependencies,
): ActivityWatchCapturePipeline {
  const collectFrontmostApp =
    dependencies.collectFrontmostApp ?? collectFrontmostAppName;
  const collectWindowTitleValue =
    dependencies.collectWindowTitle ?? collectWindowTitle;
  const writeScreenshotFile =
    dependencies.writeScreenshotFile ?? writeTimestampedScreenshotFile;
  const createSkippedResult =
    dependencies.createSkippedResult ?? createSkippedCaptureResult;
  const createCapturedResult =
    dependencies.createCapturedResult ?? createCapturedCaptureResult;

  return {
    async run(input) {
      const frontmostApp = await resolveFrontmostApp(collectFrontmostApp);
      const windowTitle = await resolveWindowTitle(collectWindowTitleValue);
      const decision = shouldSkipCapture({
        now: input.requestedAt,
        pauseUntil: dependencies.getPauseUntil?.() ?? null,
        frontmostApp,
        excludedApps: dependencies.excludedApps ?? [],
      });

      if (decision.skip) {
        return createSkippedResult({
          capturedAt: input.requestedAt,
          captureSource: input.captureSource,
          skipReason: decision.reason,
          frontmostApp,
          windowTitle,
        });
      }

      const imagePath = await writeScreenshotFile({
        screenshotsDir: dependencies.screenshotsDir,
        capturedAt: input.requestedAt,
      });

      return createCapturedResult({
        capturedAt: input.requestedAt,
        captureSource: input.captureSource,
        imagePath,
        frontmostApp,
        windowTitle,
      });
    },
  };
}

async function runCapturePipeline(
  dependencies: RunCapturePipelineDependencies,
  captureSource: ActivityWatchCaptureSource,
): Promise<ActivityWatchCapturePipelineResult> {
  const input = {
    captureSource,
    requestedAt: (dependencies.now ?? (() => new Date()))(),
  };

  try {
    return await dependencies.pipeline.run(input);
  } catch (error) {
    throw new ActivityWatchCapturePipelineError(input, { cause: error });
  }
}

async function resolveFrontmostApp(
  collectFrontmostApp: FrontmostAppCollector,
): Promise<string | null> {
  try {
    return (await collectFrontmostApp()).frontmostApp;
  } catch {
    return null;
  }
}

async function resolveWindowTitle(
  collectWindowTitle: WindowTitleCollector,
): Promise<string | null> {
  try {
    return (await collectWindowTitle()).windowTitle;
  } catch {
    return null;
  }
}
