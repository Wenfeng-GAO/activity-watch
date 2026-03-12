import { ANALYSIS_CATEGORIES } from './schema.js';

export interface ScreenshotAnalysisPromptInput {
  screenshotPath: string;
  capturedAt: string;
  frontmostApp: string | null;
  windowTitle: string | null;
}

export interface ScreenshotAnalysisPrompt {
  system: string;
  user: string;
  imagePath: string;
}

function formatOptionalContext(value: string | null): string {
  const normalized = value?.trim();
  return normalized && normalized.length > 0 ? normalized : 'unavailable';
}

export function buildScreenshotAnalysisPrompt(
  input: ScreenshotAnalysisPromptInput,
): ScreenshotAnalysisPrompt {
  const categoryGuidance = ANALYSIS_CATEGORIES.map((category) => `- ${category}`).join('\n');

  return {
    imagePath: input.screenshotPath,
    system: [
      'Analyze one macOS desktop screenshot and the accompanying capture context.',
      'Return JSON only. Do not wrap the answer in markdown, prose, or code fences.',
      'Use this exact JSON shape: {"primary_activity": string, "category": string, "secondary_activity": string | null, "subject": string, "summary": string, "confidence": number, "evidence": string[] | null}.',
      `Set "category" to exactly one approved value:\n${categoryGuidance}`,
      'If the screenshot evidence is weak or ambiguous, set both "primary_activity" and "category" to "unknown". Avoid speculation.',
      'Confidence must be a number between 0 and 1.',
    ].join('\n\n'),
    user: [
      `Screenshot path: ${input.screenshotPath}`,
      `Captured at: ${input.capturedAt}`,
      `Frontmost app: ${formatOptionalContext(input.frontmostApp)}`,
      `Window title: ${formatOptionalContext(input.windowTitle)}`,
    ].join('\n'),
  };
}
