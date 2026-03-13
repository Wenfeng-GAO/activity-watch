import { z } from 'zod';

export const ANALYSIS_CATEGORIES = [
  'coding',
  'reading',
  'writing',
  'meeting',
  'chat',
  'review',
  'ops',
  'planning',
  'browsing',
  'unknown',
] as const;

export const analysisCategorySchema = z.enum(ANALYSIS_CATEGORIES);
const rawAnalysisCategorySchema = z.string().trim().min(1);

export const analysisResultSchema = z.object({
  primary_activity: z.string().trim().min(1),
  category: rawAnalysisCategorySchema,
  secondary_activity: z.string().trim().min(1).nullable(),
  subject: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  confidence: z.number().min(0).max(1),
  evidence: z.array(z.string().trim().min(1)).nullable(),
});

export type AnalysisCategory = z.infer<typeof analysisCategorySchema>;
export type AnalysisResult = z.infer<typeof analysisResultSchema>;
