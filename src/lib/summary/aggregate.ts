import type {
  ActivityCategory,
  DailyActivityRecord,
} from '../storage/activities-repository.js';

export type DailyActivitySegment = {
  category: ActivityCategory;
  subject: string;
  startCapturedAt: string;
  endCapturedAt: string;
  sampleCount: number;
  activities: DailyActivityRecord[];
};

export type DailyAggregationResult = {
  totals: Partial<Record<ActivityCategory, number>>;
  timeline: DailyActivitySegment[];
};

const SAMPLE_DURATION_MINUTES = 10;

export function aggregateDailyActivities(
  items: DailyActivityRecord[],
): DailyAggregationResult {
  const totals: Partial<Record<ActivityCategory, number>> = {};
  const timeline: DailyActivitySegment[] = [];

  for (const activity of [...items].sort(compareActivities)) {
    totals[activity.category] =
      (totals[activity.category] ?? 0) + SAMPLE_DURATION_MINUTES;

    const previousSegment = timeline.at(-1);

    if (
      previousSegment !== undefined &&
      previousSegment.category === activity.category &&
      previousSegment.subject === activity.subject
    ) {
      previousSegment.endCapturedAt = activity.capturedAt;
      previousSegment.sampleCount += 1;
      previousSegment.activities.push(activity);
      continue;
    }

    timeline.push({
      category: activity.category,
      subject: activity.subject,
      startCapturedAt: activity.capturedAt,
      endCapturedAt: activity.capturedAt,
      sampleCount: 1,
      activities: [activity],
    });
  }

  return { totals, timeline };
}

function compareActivities(
  left: DailyActivityRecord,
  right: DailyActivityRecord,
): number {
  const capturedAtComparison = left.capturedAt.localeCompare(right.capturedAt);

  if (capturedAtComparison !== 0) {
    return capturedAtComparison;
  }

  return left.createdAt.localeCompare(right.createdAt);
}
