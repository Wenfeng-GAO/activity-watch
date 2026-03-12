import type { ActivityCategory } from '../storage/activities-repository.js';
import type { DailyAggregationResult, DailyActivitySegment } from './aggregate.js';

export type RenderDailySummaryMarkdownInput = {
  day: string;
  aggregation: DailyAggregationResult;
};

export function renderDailySummaryMarkdown(
  input: RenderDailySummaryMarkdownInput,
): string {
  const { day, aggregation } = input;
  const sampleCount = aggregation.timeline.reduce(
    (total, segment) => total + segment.sampleCount,
    0,
  );

  return [
    `# Daily Summary: ${day}`,
    '',
    '## Overview',
    `- Activity segments: ${aggregation.timeline.length}`,
    `- Samples analyzed: ${sampleCount}`,
    '',
    '## Timeline',
    ...renderTimeline(aggregation.timeline),
    '',
    '## Category Totals',
    ...renderCategoryTotals(aggregation.totals),
    '',
    '## Follow-Up',
    ...renderFollowUps(aggregation.timeline),
  ].join('\n');
}

function renderTimeline(timeline: DailyActivitySegment[]): string[] {
  if (timeline.length === 0) {
    return ['- No activity segments recorded.'];
  }

  return timeline.map((segment) => {
    const sampleLabel = segment.sampleCount === 1 ? 'sample' : 'samples';
    return `- ${formatTimeRange(segment)} | ${formatCategoryLabel(segment.category)} | ${segment.subject} | ${segment.sampleCount} ${sampleLabel}`;
  });
}

function renderCategoryTotals(
  totals: DailyAggregationResult['totals'],
): string[] {
  const entries = Object.entries(totals) as Array<[ActivityCategory, number]>;

  if (entries.length === 0) {
    return ['- No category totals available.'];
  }

  return entries
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .map(
      ([category, minutes]) =>
        `- ${formatCategoryLabel(category)}: ${minutes} minutes`,
    );
}

function renderFollowUps(timeline: DailyActivitySegment[]): string[] {
  if (timeline.length === 0) {
    return ['- No follow-up items detected.'];
  }

  const seen = new Set<string>();
  const items: string[] = [];

  for (const segment of timeline) {
    const key = `${segment.category}::${segment.subject}`;

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    items.push(
      `- Follow up on ${segment.subject} (${formatCategoryLabel(segment.category)})`,
    );
  }

  return items;
}

function formatTimeRange(segment: DailyActivitySegment): string {
  const start = formatUtcTime(segment.startCapturedAt);
  const end = formatUtcTime(segment.endCapturedAt);

  if (segment.startCapturedAt === segment.endCapturedAt) {
    return `${start} UTC`;
  }

  return `${start}-${end} UTC`;
}

function formatUtcTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toISOString().slice(11, 16);
}

function formatCategoryLabel(category: ActivityCategory): string {
  return CATEGORY_LABELS[category];
}

const CATEGORY_LABELS: Record<ActivityCategory, string> = {
  coding: 'Coding',
  reading: 'Reading',
  writing: 'Writing',
  meeting: 'Meeting',
  chat: 'Chat',
  review: 'Review',
  ops: 'Ops',
  planning: 'Planning',
  browsing: 'Browsing',
  unknown: 'Unknown',
};
