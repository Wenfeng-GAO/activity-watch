import { randomUUID } from 'node:crypto';

import type { ActivitiesRepository } from '../lib/storage/activities-repository.js';
import type { ExecuteSampleAnalysisSuccessResult } from './analysis-executor.js';

export interface PersistAnalyzedActivityDependencies {
  activitiesRepository: Pick<ActivitiesRepository, 'create'>;
  createActivityId?: () => string;
}

export function persistAnalyzedActivity(
  dependencies: PersistAnalyzedActivityDependencies,
  execution: ExecuteSampleAnalysisSuccessResult,
): void {
  const createActivityId = dependencies.createActivityId ?? randomUUID;

  dependencies.activitiesRepository.create({
    id: createActivityId(),
    sampleId: execution.sampleId,
    primaryActivity: execution.normalized.primaryActivity,
    category: execution.normalized.category,
    secondaryActivity: execution.normalized.secondaryActivity,
    subject: execution.normalized.subject,
    summary: execution.normalized.summary,
    confidence: execution.normalized.confidence,
    evidence: execution.normalized.evidence,
    rawModel: execution.rawModel,
  });
}
