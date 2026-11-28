import { describe, expect, it } from 'vitest';
import { estimateDebt, hoursFor } from '@/server/analysis/debt';
import type { Finding } from '@/server/analysis/types';

const finding = (severity: Finding['severity'], effortHours?: number): Finding => ({
  id: 'F',
  title: 't',
  detail: 'd',
  category: 'reliability',
  severity,
  effortHours,
  citations: [],
  hours: hoursFor({ severity, effortHours }),
});

describe('hoursFor', () => {
  it('uses the severity default without a model estimate', () => {
    expect(hoursFor({ severity: 'high' })).toBe(4);
  });
  it('clamps model estimates into the severity band', () => {
    expect(hoursFor({ severity: 'low', effortHours: 40 })).toBe(3);
    expect(hoursFor({ severity: 'critical', effortHours: 1 })).toBe(3);
  });
});

describe('estimateDebt', () => {
  it('is zero with no findings', () => {
    expect(estimateDebt([])).toMatchObject({ hours: 0, low: 0, high: 0 });
  });

  it('adds 30 % integration overhead and brackets the point estimate', () => {
    const d = estimateDebt([finding('critical', 6), finding('medium', 1.5), finding('medium', 1), finding('low', 1)]);
    expect(d.hours).toBe(12.25);
    expect(d.low).toBeLessThan(d.hours);
    expect(d.high).toBeGreaterThan(d.hours);
    expect(d.confidence).toBe('high');
  });

  it('widens the range when estimates are missing', () => {
    const explicit = estimateDebt([finding('high', 4), finding('high', 4)]);
    const implicit = estimateDebt([finding('high'), finding('high')]);
    expect(implicit.high - implicit.low).toBeGreaterThan(explicit.high - explicit.low);
    expect(implicit.confidence).toBe('low');
  });
});
