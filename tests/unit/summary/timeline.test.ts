import { describe, expect, it } from 'vitest';

import { aggregateSummaryTimeline } from '../../../src/lib/summary/timeline.js';
import type { DailyActivityRecord } from '../../../src/lib/storage/activities-repository.js';

describe('summary timeline aggregation', () => {
  it('merges adjacent compatible activity records into one segment', () => {
    const result = aggregateSummaryTimeline([
      buildActivity({
        id: 'activity-3',
        sampleId: 'sample-3',
        capturedAt: '2026-03-12T09:20:00.000Z',
        createdAt: '2026-03-12T09:20:05.000Z',
        category: 'coding',
        subject: 'activity-watch',
      }),
      buildActivity({
        id: 'activity-1',
        sampleId: 'sample-1',
        capturedAt: '2026-03-12T09:00:00.000Z',
        createdAt: '2026-03-12T09:00:05.000Z',
        category: 'coding',
        subject: 'activity-watch',
      }),
      buildActivity({
        id: 'activity-4',
        sampleId: 'sample-4',
        capturedAt: '2026-03-12T09:30:00.000Z',
        createdAt: '2026-03-12T09:30:05.000Z',
        category: 'reading',
        subject: 'design-doc',
      }),
      buildActivity({
        id: 'activity-2',
        sampleId: 'sample-2',
        capturedAt: '2026-03-12T09:10:00.000Z',
        createdAt: '2026-03-12T09:10:05.000Z',
        category: 'coding',
        subject: 'activity-watch',
      }),
    ]);

    expect(result).toEqual([
      {
        category: 'coding',
        subject: 'activity-watch',
        startCapturedAt: '2026-03-12T09:00:00.000Z',
        endCapturedAt: '2026-03-12T09:20:00.000Z',
        sampleCount: 3,
        activities: [
          expect.objectContaining({ id: 'activity-1' }),
          expect.objectContaining({ id: 'activity-2' }),
          expect.objectContaining({ id: 'activity-3' }),
        ],
      },
      {
        category: 'reading',
        subject: 'design-doc',
        startCapturedAt: '2026-03-12T09:30:00.000Z',
        endCapturedAt: '2026-03-12T09:30:00.000Z',
        sampleCount: 1,
        activities: [expect.objectContaining({ id: 'activity-4' })],
      },
    ]);
  });

  it('orders equal-timestamp records deterministically before merging', () => {
    const result = aggregateSummaryTimeline([
      buildActivity({
        id: 'activity-b',
        sampleId: 'sample-b',
        capturedAt: '2026-03-12T09:00:00.000Z',
        createdAt: '2026-03-12T09:00:05.000Z',
        category: 'coding',
        subject: 'activity-watch',
      }),
      buildActivity({
        id: 'activity-a',
        sampleId: 'sample-a',
        capturedAt: '2026-03-12T09:00:00.000Z',
        createdAt: '2026-03-12T09:00:05.000Z',
        category: 'coding',
        subject: 'activity-watch',
      }),
      buildActivity({
        id: 'activity-d',
        sampleId: 'sample-d',
        capturedAt: '2026-03-12T09:10:00.000Z',
        createdAt: '2026-03-12T09:10:05.000Z',
        category: 'review',
        subject: 'pull-request',
      }),
      buildActivity({
        id: 'activity-c',
        sampleId: 'sample-c',
        capturedAt: '2026-03-12T09:10:00.000Z',
        createdAt: '2026-03-12T09:10:05.000Z',
        category: 'review',
        subject: 'pull-request',
      }),
    ]);

    expect(result.map((segment) => segment.activities.map((activity) => activity.id))).toEqual([
      ['activity-a', 'activity-b'],
      ['activity-c', 'activity-d'],
    ]);
  });
});

function buildActivity(
  overrides: Partial<DailyActivityRecord> &
    Pick<DailyActivityRecord, 'id' | 'sampleId' | 'capturedAt'>,
): DailyActivityRecord {
  return {
    id: overrides.id,
    sampleId: overrides.sampleId,
    capturedAt: overrides.capturedAt,
    primaryActivity: overrides.primaryActivity ?? 'coding',
    category: overrides.category ?? 'coding',
    secondaryActivity: overrides.secondaryActivity ?? null,
    subject: overrides.subject ?? 'activity-watch',
    summary: overrides.summary ?? 'Working on activity watch.',
    confidence: overrides.confidence ?? 0.9,
    evidence: overrides.evidence ?? null,
    rawModel: overrides.rawModel ?? { category: overrides.category ?? 'coding' },
    createdAt: overrides.createdAt ?? overrides.capturedAt,
  };
}
