import { formatHours } from '@/lib/format';

/** Point estimate inside its low–high range, on a 0-based scale. */
export function RangeBar({ low, point, high }: { low: number; point: number; high: number }) {
  const max = Math.max(high * 1.15, 1);
  const pct = (v: number) => `${(v / max) * 100}%`;
  return (
    <div>
      <div
        className="relative h-7"
        role="img"
        aria-label={`Estimate ${formatHours(point)} hours, likely between ${formatHours(low)} and ${formatHours(high)} hours`}
      >
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line-strong" />
        <div className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-accent-soft ring-1 ring-inset ring-[color-mix(in_oklab,var(--accent)_35%,transparent)]" style={{ left: pct(low), width: `calc(${pct(high)} - ${pct(low)})` }} />
        <div className="absolute top-1/2 h-6 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink" style={{ left: pct(point) }} />
      </div>
      <div className="num relative mt-1 h-5 text-[0.8125rem] text-ink-3">
        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: pct(low) }}>{formatHours(low)}</span>
        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: pct(high) }}>{formatHours(high)} h</span>
      </div>
    </div>
  );
}
