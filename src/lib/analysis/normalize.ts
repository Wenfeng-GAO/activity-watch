import {
  ANALYSIS_CATEGORIES,
  type AnalysisCategory,
  type AnalysisResult,
} from './schema.js';

export type NormalizedAnalysisResult = {
  primaryActivity: string;
  category: AnalysisCategory;
  secondaryActivity: string | null;
  subject: string;
  summary: string;
  confidence: number;
  evidence: string[] | null;
};

const LOW_CONFIDENCE_THRESHOLD = 0.5;
const UNKNOWN_ACTIVITY = 'unknown';

export function normalizeAnalysisResult(
  result: AnalysisResult,
): NormalizedAnalysisResult {
  const primaryActivity = normalizeText(result.primary_activity);
  const normalizedCategory = normalizeCategory(result.category);
  const shouldUseFallbackClassification =
    result.confidence < LOW_CONFIDENCE_THRESHOLD ||
    normalizedCategory === UNKNOWN_ACTIVITY;
  const secondaryActivity = shouldUseFallbackClassification
    ? null
    : normalizeOptionalText(result.secondary_activity);
  const evidence = normalizeEvidence(result.evidence);

  return {
    primaryActivity: shouldUseFallbackClassification
      ? UNKNOWN_ACTIVITY
      : primaryActivity,
    category: shouldUseFallbackClassification
      ? UNKNOWN_ACTIVITY
      : normalizedCategory,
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

function normalizeCategory(value: string): AnalysisCategory {
  return ANALYSIS_CATEGORIES.includes(value as AnalysisCategory)
    ? (value as AnalysisCategory)
    : UNKNOWN_ACTIVITY;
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
