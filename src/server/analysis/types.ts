import { z } from 'zod';

export const SEVERITIES = ['critical', 'high', 'medium', 'low'] as const;
export const CATEGORIES = ['security', 'reliability', 'performance', 'maintainability', 'design', 'testing'] as const;

export type Severity = (typeof SEVERITIES)[number];
export type Category = (typeof CATEGORIES)[number];

const severity = z
  .string()
  .transform((s) => s.toLowerCase())
  .pipe(z.enum([...SEVERITIES, 'info']))
  .transform((s): Severity => (s === 'info' ? 'low' : s));

const category = z
  .string()
  .transform((s) => s.toLowerCase())
  .pipe(z.enum(CATEGORIES))
  .catch('maintainability');

export const citationSchema = z.object({
  path: z.string().min(1).max(500),
  startLine: z.coerce.number().int().min(1).catch(1),
  endLine: z.coerce.number().int().min(1).catch(1),
});

export const findingSchema = z.object({
  title: z.string().min(1).max(200),
  severity: severity.catch('medium'),
  category,
  detail: z.string().max(4000),
  suggestion: z.string().max(4000).optional().catch(undefined),
  /** Model's own estimate of hours needed to resolve this finding. */
  effortHours: z.coerce.number().positive().max(80).optional().catch(undefined),
  citations: z.array(citationSchema).max(5).catch([]),
});

export const llmAnalysisSchema = z.object({
  summary: z.string().max(2000).catch(''),
  findings: z.array(findingSchema).max(12).catch([]),
});

export type Citation = z.infer<typeof citationSchema>;
export type LlmFinding = z.infer<typeof findingSchema>;

export interface Finding extends LlmFinding {
  id: string;
  /** Hours this finding contributes to the debt estimate. */
  hours: number;
}

export interface DebtEstimate {
  hours: number;
  low: number;
  high: number;
  confidence: 'low' | 'medium' | 'high';
  rationale: string[];
}

export interface AnalysisResult {
  summary: string;
  findings: Finding[];
  debt: DebtEstimate;
  contextFiles: string[];
  model: string;
  promptVersion: string;
}
