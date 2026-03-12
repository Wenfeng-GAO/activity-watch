import {
  renderDailySummaryMarkdown,
} from '../lib/summary/markdown.js';
import { aggregateDailyActivities } from '../lib/summary/aggregate.js';
import {
  writeDailySummaryFile,
  type WriteDailySummaryFileInput,
} from '../lib/summary/file.js';
import type { ActivitiesRepository } from '../lib/storage/activities-repository.js';
import type { DailySummariesRepository } from '../lib/storage/daily-summaries-repository.js';

export type SummaryFileWriter = (
  input: WriteDailySummaryFileInput,
) => Promise<string>;

export interface SummaryJobDependencies {
  activitiesRepository: Pick<ActivitiesRepository, 'listByDay'>;
  dailySummariesRepository: DailySummariesRepository;
  summariesDir: string;
  writeSummaryFile?: SummaryFileWriter;
  now?: () => Date;
  createSummaryId?: (day: string) => string;
}

export interface GenerateDailySummaryInput {
  day: string;
}

export interface GenerateDailySummaryResult {
  day: string;
  summaryId: string;
  markdownPath: string;
  inputSampleCount: number;
}

export async function generateDailySummary(
  dependencies: SummaryJobDependencies,
  input: GenerateDailySummaryInput,
): Promise<GenerateDailySummaryResult> {
  const writeSummaryFile =
    dependencies.writeSummaryFile ?? writeDailySummaryFile;
  const now = dependencies.now ?? (() => new Date());
  const createSummaryId =
    dependencies.createSummaryId ?? ((day: string) => `summary-${day}`);
  const existingSummary =
    dependencies.dailySummariesRepository.getByDay(input.day);
  const summaryId = existingSummary?.id ?? createSummaryId(input.day);
  let inputSampleCount = 0;

  if (existingSummary === null) {
    dependencies.dailySummariesRepository.create({
      id: summaryId,
      day: input.day,
      status: 'pending',
    });
  } else {
    dependencies.dailySummariesRepository.update(summaryId, {
      status: 'pending',
      markdownPath: null,
      generatedAt: null,
      inputSampleCount: 0,
      rawModel: null,
    });
  }

  try {
    const activities = dependencies.activitiesRepository.listByDay(input.day);
    inputSampleCount = activities.length;
    const aggregation = aggregateDailyActivities(activities);
    const markdown = renderDailySummaryMarkdown({
      day: input.day,
      aggregation,
    });
    const markdownPath = await writeSummaryFile({
      summariesDir: dependencies.summariesDir,
      day: input.day,
      markdown,
    });

    dependencies.dailySummariesRepository.update(summaryId, {
      status: 'success',
      markdownPath,
      generatedAt: now().toISOString(),
      inputSampleCount,
      rawModel: null,
    });

    return {
      day: input.day,
      summaryId,
      markdownPath,
      inputSampleCount,
    };
  } catch (error) {
    dependencies.dailySummariesRepository.update(summaryId, {
      status: 'failed',
      markdownPath: null,
      generatedAt: null,
      inputSampleCount,
      rawModel: null,
    });

    throw error;
  }
}
