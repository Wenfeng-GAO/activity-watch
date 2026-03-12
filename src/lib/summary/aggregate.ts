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
  timeline: DailyActivitySegment[];
};

export function aggregateDailyActivities(
  items: DailyActivityRecord[],
): DailyAggregationResult {
  const timeline: DailyActivitySegment[] = [];

  for (const activity of [...items].sort(compareActivities)) {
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

  return { timeline };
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
