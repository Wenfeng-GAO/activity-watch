import { describe, expect, it } from 'vitest';

import { normalizeAnalysisResult } from '../../../src/lib/analysis/normalize';
import { analysisResultSchema } from '../../../src/lib/analysis/schema';

describe('normalizeAnalysisResult', () => {
  it('maps a validated raw analysis payload into the storage-ready activity shape', () => {
    const parsed = analysisResultSchema.parse({
      primary_activity: '  coding review  ',
      category: 'coding',
      secondary_activity: ' Editing   failing\n tests ',
      subject: '  activity-watch  ',
      summary: ' Working on \n normalization logic. ',
      confidence: 0.9123,
      evidence: [' VS Code is visible ', ' Vitest output is open '],
    });

    expect(normalizeAnalysisResult(parsed)).toEqual({
      primaryActivity: 'coding review',
      category: 'coding',
      secondaryActivity: 'Editing failing tests',
      subject: 'activity-watch',
      summary: 'Working on normalization logic.',
      confidence: 0.9123,
      evidence: ['VS Code is visible', 'Vitest output is open'],
    });
  });

  it('collapses missing or noisy optional values to null', () => {
    const parsed = analysisResultSchema.parse({
      primary_activity: 'coding',
      category: 'coding',
      secondary_activity: ' coding ',
      subject: 'activity-watch',
      summary: 'Reviewing the analysis result.',
      confidence: 0.67,
      evidence: [],
    });

    expect(normalizeAnalysisResult(parsed)).toEqual({
      primaryActivity: 'coding',
      category: 'coding',
      secondaryActivity: null,
      subject: 'activity-watch',
      summary: 'Reviewing the analysis result.',
      confidence: 0.67,
      evidence: null,
    });
  });
});
