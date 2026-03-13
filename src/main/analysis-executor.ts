import { normalizeAnalysisResult, type NormalizedAnalysisResult } from '../lib/analysis/normalize.js';
import {
  type ScreenshotAnalysisProvider,
  type ScreenshotAnalysisProviderInput,
  type ScreenshotAnalysisProviderResult,
} from '../lib/analysis/provider.js';
import { type ScreenshotAnalysisPromptInput } from '../lib/analysis/prompt.js';
import { analysisResultSchema } from '../lib/analysis/schema.js';
import { type SamplesRepository } from '../lib/storage/samples-repository.js';
import { evaluateAnalysisRetryPolicy } from './analysis-retry-policy.js';
import { buildScreenshotAnalysisProviderInput } from './provider-input.js';

export type BuildScreenshotAnalysisProviderInput = (
  input: ScreenshotAnalysisPromptInput,
) => Promise<ScreenshotAnalysisProviderInput>;

export type SampleAnalysisWorkItem = {
  id: string;
  capturedAt: string;
  imagePath: string | null;
  frontmostApp: string | null;
  windowTitle: string | null;
  analysisAttempts: number;
};

export interface ExecuteSampleAnalysisDependencies {
  samplesRepository: Pick<SamplesRepository, 'update'>;
  provider: ScreenshotAnalysisProvider;
  buildProviderInput?: BuildScreenshotAnalysisProviderInput;
  now?: () => Date;
}

export interface ExecuteSampleAnalysisSuccessResult {
  status: 'success';
  sampleId: string;
  rawModel: unknown;
  normalized: NormalizedAnalysisResult;
  providerResult: ScreenshotAnalysisProviderResult;
}

export interface ExecuteSampleAnalysisFailureResult {
  status: 'failed';
  sampleId: string;
  errorMessage: string;
}

export type ExecuteSampleAnalysisResult =
  | ExecuteSampleAnalysisSuccessResult
  | ExecuteSampleAnalysisFailureResult;

export async function executeSampleAnalysis(
  dependencies: ExecuteSampleAnalysisDependencies,
  sample: SampleAnalysisWorkItem,
): Promise<ExecuteSampleAnalysisResult> {
  const buildProviderInput =
    dependencies.buildProviderInput ?? buildScreenshotAnalysisProviderInput;
  const nextAnalysisAttempt = sample.analysisAttempts + 1;

  try {
    const providerResult = await dependencies.provider.analyzeScreenshot(
      await buildProviderInput({
        screenshotPath: requireImagePath(sample),
        capturedAt: sample.capturedAt,
        frontmostApp: sample.frontmostApp,
        windowTitle: sample.windowTitle,
      }),
    );
    const rawModel = JSON.parse(providerResult.rawText) as unknown;
    const normalized = normalizeAnalysisResult(
      analysisResultSchema.parse(rawModel),
    );

    dependencies.samplesRepository.update(sample.id, {
      analysisStatus: 'success',
      analysisAttempts: nextAnalysisAttempt,
      analysisLastFailedAt: null,
      analysisNextRetryAt: null,
      errorMessage: null,
    });

    return {
      status: 'success',
      sampleId: sample.id,
      rawModel,
      normalized,
      providerResult,
    };
  } catch (error) {
    const errorMessage = getErrorMessage(error);
    const failedAt = (dependencies.now?.() ?? new Date()).toISOString();
    const retryPolicy = evaluateAnalysisRetryPolicy({
      attempts: nextAnalysisAttempt,
      lastFailedAt: failedAt,
      now: failedAt,
    });

    dependencies.samplesRepository.update(sample.id, {
      analysisStatus: 'failed',
      analysisAttempts: nextAnalysisAttempt,
      analysisLastFailedAt: failedAt,
      analysisNextRetryAt: retryPolicy.nextEligibleAt,
      errorMessage,
    });

    return {
      status: 'failed',
      sampleId: sample.id,
      errorMessage,
    };
  }
}

function requireImagePath(sample: SampleAnalysisWorkItem): string {
  if (sample.imagePath) {
    return sample.imagePath;
  }

  throw new Error(`Sample ${sample.id} is missing an image path.`);
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}
