import type { Category, Severity } from './types';

export const SEVERITY_ORDER: Severity[] = ['critical', 'high', 'medium', 'low'];

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const CATEGORY_LABEL: Record<Category, string> = {
  security: 'Security',
  reliability: 'Reliability',
  performance: 'Performance',
  maintainability: 'Maintainability',
  design: 'Design',
  testing: 'Testing',
};

/** The worst severity in a list, used to colour a pull request row. */
export function worstSeverity(list: { severity: Severity }[]): Severity | null {
  for (const s of SEVERITY_ORDER) if (list.some((f) => f.severity === s)) return s;
  return null;
}
