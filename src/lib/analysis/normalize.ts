import type { AnalysisCategory, AnalysisResult } from './schema.js';

export type NormalizedAnalysisResult = {
  primaryActivity: string;
  category: AnalysisCategory;
  secondaryActivity: string | null;
  subject: string;
  summary: string;
  confidence: number;
  evidence: string[] | null;
};

export function normalizeAnalysisResult(
  result: AnalysisResult,
): NormalizedAnalysisResult {
  const primaryActivity = normalizeText(result.primary_activity);
  const secondaryActivity = normalizeOptionalText(result.secondary_activity);
  const evidence = normalizeEvidence(result.evidence);

  return {
    primaryActivity,
    category: result.category,
    secondaryActivity:
      secondaryActivity !== null &&
      secondaryActivity.toLowerCase() === primaryActivity.toLowerCase()
        ? null
        : secondaryActivity,
    subject: normalizeText(result.subject),
    summary: normalizeText(result.summary),
    confidence: result.confidence,
    evidence,
  };
}

function normalizeOptionalText(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const normalized = normalizeText(value);
  return normalized.length > 0 ? normalized : null;
}

function normalizeEvidence(value: string[] | null): string[] | null {
  if (value === null) {
    return null;
  }

  const normalized = Array.from(
    new Set(value.map((item) => normalizeText(item)).filter((item) => item.length > 0)),
  );

  return normalized.length > 0 ? normalized : null;
}

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}
