import type {
  ActivityCategory,
  DailyActivityRecord,
} from '../storage/activities-repository.js';
import {
  aggregateSummaryTimeline,
  type DailyActivitySegment,
} from './timeline.js';

export type { DailyActivitySegment } from './timeline.js';

export type DailyAggregationResult = {
  totals: Partial<Record<ActivityCategory, number>>;
  timeline: DailyActivitySegment[];
};

const SAMPLE_DURATION_MINUTES = 10;

export function aggregateDailyActivities(
  items: DailyActivityRecord[],
): DailyAggregationResult {
  const totals: Partial<Record<ActivityCategory, number>> = {};

  for (const activity of items) {
    totals[activity.category] =
      (totals[activity.category] ?? 0) + SAMPLE_DURATION_MINUTES;
  }

  const timeline = aggregateSummaryTimeline(items);

  return { totals, timeline };
}
