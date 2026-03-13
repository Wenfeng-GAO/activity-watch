import { randomUUID } from 'node:crypto';

import type { ScreenshotAnalysisProvider } from '../lib/analysis/provider.js';
import { type ActivitiesRepository } from '../lib/storage/activities-repository.js';
import { type SamplesRepository } from '../lib/storage/samples-repository.js';
import { persistAnalyzedActivity } from './activity-persistence.js';
import {
  executeSampleAnalysis,
  type BuildScreenshotAnalysisProviderInput,
} from './analysis-executor.js';

export type { BuildScreenshotAnalysisProviderInput } from './analysis-executor.js';

export interface AnalysisQueueDependencies {
  samplesRepository: SamplesRepository;
  activitiesRepository: ActivitiesRepository;
  provider: ScreenshotAnalysisProvider;
  createActivityId?: () => string;
  buildProviderInput?: BuildScreenshotAnalysisProviderInput;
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
    const execution = await executeSampleAnalysis(
      {
        samplesRepository: dependencies.samplesRepository,
        provider: dependencies.provider,
        buildProviderInput: dependencies.buildProviderInput,
      },
      sample,
    );

    if (execution.status === 'success') {
      persistAnalyzedActivity(
        {
          activitiesRepository: dependencies.activitiesRepository,
          createActivityId,
        },
        execution,
      );
      processedSampleIds.push(sample.id);
    }
  }

  return { processedSampleIds };
}
