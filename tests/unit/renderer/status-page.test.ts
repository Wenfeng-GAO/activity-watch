import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { StatusPage } from '../../../src/renderer/pages/StatusPage';

describe('status page', () => {
  it('renders the current state and today counters', () => {
    const html = renderToStaticMarkup(
      createElement(StatusPage, {
        stateLabel: 'Running',
        todaySampleCount: 12,
        todayAnalyzedCount: 9,
      }),
    );

    expect(html).toContain('Activity Watch Status');
    expect(html).toContain('Running');
    expect(html).toContain('12');
    expect(html).toContain('9');
    expect(html).toContain('Samples Today');
    expect(html).toContain('Analyzed Today');
  });

  it('renders recent timeline items with time ranges and summaries', () => {
    const html = renderToStaticMarkup(
      createElement(StatusPage, {
        stateLabel: 'Running',
        todaySampleCount: 12,
        todayAnalyzedCount: 9,
        recentTimeline: [
          {
            id: 'segment-1',
            startCapturedAt: '2026-03-12T09:00:00.000Z',
            endCapturedAt: '2026-03-12T09:20:00.000Z',
            summary: 'Coding the daily summary pipeline.',
          },
          {
            id: 'segment-2',
            startCapturedAt: '2026-03-12T09:20:00.000Z',
            endCapturedAt: '2026-03-12T09:30:00.000Z',
            summary: 'Reviewing timeline rendering output.',
          },
        ],
      }),
    );

    expect(html).toContain('Recent Timeline');
    expect(html).toContain('09:00-09:20 UTC');
    expect(html).toContain('Coding the daily summary pipeline.');
    expect(html).toContain('09:20-09:30 UTC');
    expect(html).toContain('Reviewing timeline rendering output.');
  });
});
