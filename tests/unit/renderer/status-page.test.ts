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
});
