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

export function aggregateSummaryTimeline(
  items: DailyActivityRecord[],
): DailyActivitySegment[] {
  const timeline: DailyActivitySegment[] = [];

  for (const activity of [...items].sort(compareActivities)) {
    const previousSegment = timeline.at(-1);

    if (isCompatibleWithPreviousSegment(previousSegment, activity)) {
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

  return timeline;
}

function isCompatibleWithPreviousSegment(
  segment: DailyActivitySegment | undefined,
  activity: DailyActivityRecord,
): segment is DailyActivitySegment {
  return (
    segment !== undefined &&
    segment.category === activity.category &&
    segment.subject === activity.subject
  );
}

function compareActivities(
  left: DailyActivityRecord,
  right: DailyActivityRecord,
): number {
  const capturedAtComparison = left.capturedAt.localeCompare(right.capturedAt);

  if (capturedAtComparison !== 0) {
    return capturedAtComparison;
  }

  const createdAtComparison = left.createdAt.localeCompare(right.createdAt);

  if (createdAtComparison !== 0) {
    return createdAtComparison;
  }

  return left.id.localeCompare(right.id);
}
