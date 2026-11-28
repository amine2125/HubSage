import { SEVERITY_ORDER } from '@/lib/severity';
import type { Severity } from '@/lib/types';
import { cn, formatHours } from '@/lib/format';

interface Segment {
  severity: Severity;
  hours: number;
}

const MAX_CELLS = 160;

/**
 * The ledger: one square per hour of estimated debt, most severe first.
 * A fractional hour renders as a faded square.
 */
export function DebtLedger({
  segments,
  overheadHours = 0,
  animate = false,
  className,
  label,
  size = 'md',
}: {
  segments: Segment[];
  overheadHours?: number;
  animate?: boolean;
  className?: string;
  label: string;
  size?: 'md' | 'lg';
}) {
  const ordered = SEVERITY_ORDER.map((s) => ({
    severity: s,
    hours: segments.filter((x) => x.severity === s).reduce((n, x) => n + x.hours, 0),
  })).filter((s) => s.hours > 0);

  const cells: { sev: Severity | 'overhead'; partial: boolean }[] = [];
  const push = (sev: Severity | 'overhead', hours: number) => {
    const whole = Math.floor(hours);
    for (let i = 0; i < whole; i++) cells.push({ sev, partial: false });
    if (hours - whole >= 0.25) cells.push({ sev, partial: true });
  };
  ordered.forEach((s) => push(s.severity, s.hours));
  if (overheadHours > 0) push('overhead', overheadHours);

  const shown = cells.slice(0, MAX_CELLS);
  const hidden = cells.length - shown.length;

  return (
    <div className={className}>
      <div className={cn('ledger', size === 'lg' && 'ledger-lg')} role="img" aria-label={label}>
        {shown.map((c, i) => (
          <span
            key={i}
            className={cn('ledger-cell', animate && 'cell-enter')}
            data-sev={c.sev === 'overhead' ? undefined : c.sev}
            data-partial={c.partial || undefined}
            style={animate ? ({ '--d': `${120 + i * 14}ms` } as React.CSSProperties) : undefined}
          />
        ))}
      </div>
      {hidden > 0 && <p className="mt-2 text-sm text-ink-3">+{formatHours(hidden)} more hours not drawn</p>}
    </div>
  );
}

export function LedgerKey({ withOverhead = false }: { withOverhead?: boolean }) {
  const items: { key: string; label: string; sev?: Severity }[] = [
    { key: 'critical', label: 'Critical', sev: 'critical' },
    { key: 'high', label: 'High', sev: 'high' },
    { key: 'medium', label: 'Medium', sev: 'medium' },
    { key: 'low', label: 'Low', sev: 'low' },
  ];
  if (withOverhead) items.push({ key: 'overhead', label: 'Review & tests' });
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem] text-ink-2">
      {items.map((it) => (
        <li key={it.key} className="inline-flex items-center gap-1.5">
          <span className="ledger-cell inline-block size-2.5" data-sev={it.sev} aria-hidden="true" />
          {it.label}
        </li>
      ))}
      <li className="text-ink-3">1 square = 1 hour</li>
    </ul>
  );
}
