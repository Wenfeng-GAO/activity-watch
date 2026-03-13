import { describe, expect, it } from 'vitest';

import { analysisResultSchema } from '../../../src/lib/analysis/schema';

describe('analysisResultSchema', () => {
  it('parses a valid multimodal analysis payload', () => {
    const result = analysisResultSchema.parse({
      primary_activity: 'coding',
      category: 'coding',
      secondary_activity: 'editing tests',
      subject: 'activity-watch',
      summary: 'Working on the analysis schema story.',
      confidence: 0.91,
      evidence: ['VS Code is visible', 'Vitest output is open'],
    });

    expect(result).toEqual({
      primary_activity: 'coding',
      category: 'coding',
      secondary_activity: 'editing tests',
      subject: 'activity-watch',
      summary: 'Working on the analysis schema story.',
      confidence: 0.91,
      evidence: ['VS Code is visible', 'Vitest output is open'],
    });
  });

  it('parses non-empty category strings so normalization can apply the safe fallback later', () => {
    const result = analysisResultSchema.safeParse({
      primary_activity: 'triaging notifications',
      category: 'email',
      secondary_activity: 'sorting inbox labels',
      subject: 'mail',
      summary: 'Reviewing recent email traffic.',
      confidence: 0.62,
      evidence: ['Gmail is visible'],
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      primary_activity: 'triaging notifications',
      category: 'email',
      secondary_activity: 'sorting inbox labels',
      subject: 'mail',
      summary: 'Reviewing recent email traffic.',
      confidence: 0.62,
      evidence: ['Gmail is visible'],
    });
  });

  it('rejects confidence values outside the 0..1 range', () => {
    const result = analysisResultSchema.safeParse({
      primary_activity: 'coding',
      category: 'coding',
      secondary_activity: null,
      subject: 'activity-watch',
      summary: 'Fixing the analysis schema.',
      confidence: 1.2,
      evidence: null,
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'too_big',
          path: ['confidence'],
          maximum: 1,
        }),
      ]),
    );
  });
});
