import { randomUUID } from 'node:crypto';

import { normalizeAnalysisResult } from '../lib/analysis/normalize.js';
import { buildScreenshotAnalysisPrompt } from '../lib/analysis/prompt.js';
import { type ScreenshotAnalysisProvider } from '../lib/analysis/provider.js';
import { analysisResultSchema } from '../lib/analysis/schema.js';
import { type ActivitiesRepository } from '../lib/storage/activities-repository.js';
import { type SamplesRepository } from '../lib/storage/samples-repository.js';

export interface AnalysisQueueDependencies {
  samplesRepository: SamplesRepository;
  activitiesRepository: ActivitiesRepository;
  provider: ScreenshotAnalysisProvider;
  createActivityId?: () => string;
}

export interface ProcessPendingAnalysesResult {
  processedSampleIds: string[];
}

export async function processPendingAnalyses(
  dependencies: AnalysisQueueDependencies,
): Promise<ProcessPendingAnalysesResult> {
  const createActivityId = dependencies.createActivityId ?? randomUUID;
  const processedSampleIds: string[] = [];

  for (const sample of dependencies.samplesRepository.listPendingAnalysisWork()) {
    const nextAnalysisAttempt = sample.analysisAttempts + 1;

    try {
      const rawModel = JSON.parse(
        (
          await dependencies.provider.analyzeScreenshot(
            buildScreenshotAnalysisPrompt({
              screenshotPath: sample.imagePath ?? '',
              capturedAt: sample.capturedAt,
              frontmostApp: sample.frontmostApp,
              windowTitle: sample.windowTitle,
            }),
          )
        ).rawText,
      ) as unknown;
      const normalized = normalizeAnalysisResult(
        analysisResultSchema.parse(rawModel),
      );

      dependencies.activitiesRepository.create({
        id: createActivityId(),
        sampleId: sample.id,
        primaryActivity: normalized.primaryActivity,
        category: normalized.category,
        secondaryActivity: normalized.secondaryActivity,
        subject: normalized.subject,
        summary: normalized.summary,
        confidence: normalized.confidence,
        evidence: normalized.evidence,
        rawModel,
      });
      dependencies.samplesRepository.update(sample.id, {
        analysisStatus: 'success',
        analysisAttempts: nextAnalysisAttempt,
        errorMessage: null,
      });
      processedSampleIds.push(sample.id);
    } catch (error) {
      dependencies.samplesRepository.update(sample.id, {
        analysisStatus: 'failed',
        analysisAttempts: nextAnalysisAttempt,
        errorMessage: getErrorMessage(error),
      });
    }
  }

  return { processedSampleIds };
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}
