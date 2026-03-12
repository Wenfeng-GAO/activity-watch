import { describe, expect, it } from 'vitest';

import { aggregateDailyActivities } from '../../../src/lib/summary/aggregate';
import type { DailyActivityRecord } from '../../../src/lib/storage/activities-repository';
import { renderDailySummaryMarkdown } from '../../../src/lib/summary/markdown';

describe('daily summary markdown renderer', () => {
  it('renders overview, timeline, category totals, and follow-up sections', () => {
    const aggregation = aggregateDailyActivities([
      buildActivity({
        id: 'activity-1',
        sampleId: 'sample-1',
        capturedAt: '2026-03-12T09:00:00.000Z',
        category: 'coding',
        subject: 'activity-watch',
        summary: 'Working on the markdown renderer.',
      }),
      buildActivity({
        id: 'activity-2',
        sampleId: 'sample-2',
        capturedAt: '2026-03-12T09:10:00.000Z',
        category: 'coding',
        subject: 'activity-watch',
        summary: 'Still working on the markdown renderer.',
      }),
      buildActivity({
        id: 'activity-3',
        sampleId: 'sample-3',
        capturedAt: '2026-03-12T09:20:00.000Z',
        category: 'reading',
        subject: 'design-doc',
        summary: 'Reading the summary design document.',
      }),
    ]);

    const markdown = renderDailySummaryMarkdown({
      day: '2026-03-12',
      aggregation,
    });

    expect(markdown).toContain('# Daily Summary: 2026-03-12');
    expect(markdown).toContain('## Overview');
    expect(markdown).toContain('- Activity segments: 2');
    expect(markdown).toContain('- Samples analyzed: 3');
    expect(markdown).toContain('## Timeline');
    expect(markdown).toContain(
      '- 09:00-09:10 UTC | Coding | activity-watch | 2 samples',
    );
    expect(markdown).toContain(
      '- 09:20 UTC | Reading | design-doc | 1 sample',
    );
    expect(markdown).toContain('## Category Totals');
    expect(markdown).toContain('- Coding: 20 minutes');
    expect(markdown).toContain('- Reading: 10 minutes');
    expect(markdown).toContain('## Follow-Up');
    expect(markdown).toContain('- Follow up on activity-watch (Coding)');
    expect(markdown).toContain('- Follow up on design-doc (Reading)');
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
