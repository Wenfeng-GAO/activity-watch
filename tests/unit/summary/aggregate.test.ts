import { describe, expect, it } from 'vitest';

import { aggregateDailyActivities } from '../../../src/lib/summary/aggregate';
import type { DailyActivityRecord } from '../../../src/lib/storage/activities-repository';

describe('daily aggregation', () => {
  it('merges consecutive records with the same category and subject', () => {
    const result = aggregateDailyActivities([
      buildActivity({
        id: 'activity-1',
        sampleId: 'sample-1',
        capturedAt: '2026-03-12T09:00:00.000Z',
        category: 'coding',
        subject: 'activity-watch',
        summary: 'Working on summary aggregation.',
      }),
      buildActivity({
        id: 'activity-2',
        sampleId: 'sample-2',
        capturedAt: '2026-03-12T09:10:00.000Z',
        category: 'coding',
        subject: 'activity-watch',
        summary: 'Still working on summary aggregation.',
      }),
    ]);

    expect(result.timeline).toEqual([
      {
        category: 'coding',
        subject: 'activity-watch',
        startCapturedAt: '2026-03-12T09:00:00.000Z',
        endCapturedAt: '2026-03-12T09:10:00.000Z',
        sampleCount: 2,
        activities: [
          expect.objectContaining({ id: 'activity-1' }),
          expect.objectContaining({ id: 'activity-2' }),
        ],
      },
    ]);

    expect(result.totals).toEqual({
      coding: 20,
    });
  });

  it('computes category totals from raw activity records instead of merged segments', () => {
    const result = aggregateDailyActivities([
      buildActivity({
        id: 'activity-1',
        sampleId: 'sample-1',
        capturedAt: '2026-03-12T09:00:00.000Z',
        category: 'coding',
        subject: 'activity-watch',
      }),
      buildActivity({
        id: 'activity-2',
        sampleId: 'sample-2',
        capturedAt: '2026-03-12T09:10:00.000Z',
        category: 'coding',
        subject: 'activity-watch',
      }),
      buildActivity({
        id: 'activity-3',
        sampleId: 'sample-3',
        capturedAt: '2026-03-12T09:20:00.000Z',
        category: 'coding',
        subject: 'repo-review',
      }),
      buildActivity({
        id: 'activity-4',
        sampleId: 'sample-4',
        capturedAt: '2026-03-12T09:30:00.000Z',
        category: 'reading',
        subject: 'design-doc',
      }),
    ]);

    expect(result.timeline).toHaveLength(3);
    expect(result.timeline.map((segment) => segment.sampleCount)).toEqual([2, 1, 1]);
    expect(result.totals).toEqual({
      coding: 30,
      reading: 10,
    });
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
