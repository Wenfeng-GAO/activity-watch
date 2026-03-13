import {
  createActivityWatchSummaryWriterService,
  type ActivityWatchSummaryWriterServiceDependencies,
  type SummaryFileWriter,
  type WriteDailySummaryInput,
  type WriteDailySummaryResult,
} from './summary-writer.js';

export type SummaryJobDependencies =
  ActivityWatchSummaryWriterServiceDependencies;
export type GenerateDailySummaryInput = WriteDailySummaryInput;
export type GenerateDailySummaryResult = WriteDailySummaryResult;
export type { SummaryFileWriter };

export async function generateDailySummary(
  dependencies: SummaryJobDependencies,
  input: GenerateDailySummaryInput,
): Promise<GenerateDailySummaryResult> {
  return createActivityWatchSummaryWriterService(
    dependencies,
  ).writeDailySummary(input);
}
