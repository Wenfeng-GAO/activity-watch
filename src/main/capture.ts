import type {
  CreateCapturedSampleInput,
  CreateSkippedSampleInput,
  SamplesRepository,
} from '../lib/storage/samples-repository.js';
import { isExcludedApp } from './excluded-app-matcher.js';

export type CaptureSkipReason = 'paused' | 'excluded-app';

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
