import { describe, expect, it } from 'vitest';
import { llmAnalysisSchema } from '@/server/analysis/types';

describe('llmAnalysisSchema', () => {
  it('normalizes loose model output', () => {
    const parsed = llmAnalysisSchema.parse({
      summary: 'ok',
      findings: [
        { title: 'A', severity: 'HIGH', category: 'Security', detail: 'x', effortHours: '3', citations: [{ path: 'a.ts', startLine: '4', endLine: 9 }] },
        { title: 'B', severity: 'info', category: 'unknown', detail: 'y' },
        { title: 'C', severity: 'blocker', category: 'design', detail: 'z', citations: 'nope' },
      ],
    });
    expect(parsed.findings[0]).toMatchObject({ severity: 'high', category: 'security', effortHours: 3, citations: [{ startLine: 4 }] });
    expect(parsed.findings[1]).toMatchObject({ severity: 'low', category: 'maintainability' });
    expect(parsed.findings[2]).toMatchObject({ severity: 'medium', citations: [] });
  });

  it('survives a missing findings array', () => {
    expect(llmAnalysisSchema.parse({ summary: 's' }).findings).toEqual([]);
  });
});
