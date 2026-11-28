import type { DebtEstimate, Finding, LlmFinding, Severity } from './types';

/** Default effort per severity, and the band a model estimate is clamped into. */
export const SEVERITY_HOURS: Record<Severity, { default: number; min: number; max: number }> = {
  critical: { default: 6, min: 3, max: 24 },
  high: { default: 4, min: 2, max: 16 },
  medium: { default: 2, min: 0.5, max: 8 },
  low: { default: 0.5, min: 0.25, max: 3 },
};

/** Share added for review, tests and integration of the fixes. */
export const INTEGRATION_OVERHEAD = 0.3;

const round = (n: number) => Math.round(n * 4) / 4; // quarter hours

export function hoursFor(finding: Pick<LlmFinding, 'severity' | 'effortHours'>): number {
  const band = SEVERITY_HOURS[finding.severity];
  const raw = finding.effortHours ?? band.default;
  return round(Math.min(band.max, Math.max(band.min, raw)));
}

/**
 * Estimates the hours needed to pay back the debt a pull request introduces.
 * Each finding costs its (clamped) effort; integration overhead is added on top.
 * The range widens when the model gave fewer explicit estimates.
 */
export function estimateDebt(findings: Finding[]): DebtEstimate {
  if (findings.length === 0) {
    return { hours: 0, low: 0, high: 0, confidence: 'medium', rationale: ['No debt-bearing findings in this change.'] };
  }

  const base = findings.reduce((sum, f) => sum + f.hours, 0);
  const overhead = Math.max(0.5, base * INTEGRATION_OVERHEAD);
  const hours = round(base + overhead);

  const explicit = findings.filter((f) => f.effortHours !== undefined).length / findings.length;
  const spread = explicit >= 0.75 ? 0.25 : explicit >= 0.4 ? 0.4 : 0.6;
  const confidence: DebtEstimate['confidence'] = explicit >= 0.75 && findings.length >= 2 ? 'high' : explicit >= 0.4 ? 'medium' : 'low';

  const bySeverity = (['critical', 'high', 'medium', 'low'] as const)
    .map((s) => [s, findings.filter((f) => f.severity === s)] as const)
    .filter(([, list]) => list.length > 0)
    .map(([s, list]) => `${list.length} ${s} (${round(list.reduce((n, f) => n + f.hours, 0))} h)`);

  return {
    hours,
    low: round(Math.max(0.25, hours * (1 - spread))),
    high: round(hours * (1 + spread)),
    confidence,
    rationale: [
      `Findings: ${bySeverity.join(', ')}.`,
      `Review, tests and integration: +${round(overhead)} h (${Math.round(INTEGRATION_OVERHEAD * 100)} %, at least 30 min).`,
      `${Math.round(explicit * 100)} % of findings carry an explicit effort estimate; range ±${Math.round(spread * 100)} %.`,
    ],
  };
}
