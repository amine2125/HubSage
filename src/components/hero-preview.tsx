import { GitPullRequest } from 'lucide-react';
import { DebtLedger } from './debt-ledger';
import { SeverityBadge } from './severity';

type Line = { n: number | null; kind: 'ctx' | 'add' | 'del' | 'hunk'; code: string };

const LINES: Line[] = [
  { n: null, kind: 'hunk', code: '@@ -38,9 +38,24 @@ export async function deliverWithRetry(' },
  { n: 38, kind: 'ctx', code: '  const body = JSON.stringify(event.payload);' },
  { n: 39, kind: 'del', code: '  await dispatchWebhook(event);' },
  { n: 39, kind: 'add', code: '  for (let attempt = 1; attempt <= max; attempt++) {' },
  { n: 40, kind: 'add', code: '    const res = await fetch(event.url, {' },
  { n: 41, kind: 'add', code: "      method: 'POST', body," },
  { n: 42, kind: 'add', code: "      headers: { 'Content-Type': 'application/json' }," },
  { n: 43, kind: 'add', code: '    });' },
  { n: 44, kind: 'add', code: '    if (res.ok) return;' },
  { n: 45, kind: 'add', code: '    await sleep(2 ** attempt * Math.random() * 1000);' },
  { n: 46, kind: 'add', code: '  }' },
];

const STYLE: Record<Line['kind'], string> = {
  hunk: 'text-ink-3 bg-sunken',
  ctx: 'text-ink-2',
  add: 'bg-[var(--add-bg)] text-[var(--add-ink)]',
  del: 'bg-[var(--del-bg)] text-[var(--del-ink)]',
};

const SIGN: Record<Line['kind'], string> = { hunk: '', ctx: ' ', add: '+', del: '−' };

/**
 * The product itself, as live HTML: a real-looking diff, the finding pinned to
 * the line it is about, and the hours it costs. Enters once on load.
 */
export function HeroPreview() {
  return (
    <figure className="panel overflow-hidden shadow-[var(--shadow-pop)]" aria-label="Example: HubSage reviewing a pull request">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <GitPullRequest className="size-4 text-[var(--add-ink)]" aria-hidden="true" />
        <p className="min-w-0 flex-1 truncate text-sm font-medium">
          Retry failed webhook deliveries <span className="text-ink-3">#482</span>
        </p>
        <span className="num hidden text-[0.8125rem] text-ink-3 sm:inline">
          <span className="text-[var(--add-ink)]">+486</span> <span className="text-[var(--del-ink)]">−52</span>
        </span>
      </div>

      <div className="border-b border-line px-4 py-2 font-mono text-[0.75rem] text-ink-3" translate="no">
        src/webhooks/retry-queue.ts
      </div>

      <div className="relative overflow-x-auto font-mono text-[0.75rem] leading-[1.75] sm:text-[0.78rem]" translate="no">
        <table className="w-full border-collapse">
          <tbody>
            {LINES.map((l, i) => (
              <tr key={i} className={`enter ${STYLE[l.kind]}`} style={{ '--d': `${80 + i * 45}ms` } as React.CSSProperties}>
                <td className="num w-10 select-none pr-2 text-right align-top text-ink-3/70">{l.n ?? ''}</td>
                <td className="w-4 select-none align-top">{SIGN[l.kind]}</td>
                <td className="whitespace-pre pr-4">{l.code}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div
        className="enter mx-3 mb-3 mt-1 rounded-[10px] border border-line bg-surface p-3.5 shadow-[var(--shadow-pop)] sm:mx-4"
        style={{ '--d': '700ms' } as React.CSSProperties}
      >
        <div className="flex items-center justify-between gap-3">
          <SeverityBadge severity="critical" />
          <span className="num text-sm font-semibold">6 h</span>
        </div>
        <p className="mt-1.5 text-[0.9375rem] font-medium leading-snug">Retries re-send the payload without an idempotency key</p>
        <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-2">
          <span className="font-mono text-[0.75rem]">charges.ts:112</span> already sets one. A timeout followed by a retry can apply a refund twice.
        </p>
      </div>

      <figcaption className="flex flex-col gap-3 border-t border-line bg-sunken/60 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-5">
        <div className="shrink-0">
          <p className="text-[0.8125rem] text-ink-3">Debt added</p>
          <p className="num font-display text-2xl font-semibold leading-tight tracking-[-0.03em]">12.25 h</p>
        </div>
        <DebtLedger
          animate
          className="min-w-0 flex-1"
          label="12.25 hours: 6 critical, 2.5 medium, 1 low, 2.75 review and tests"
          segments={[
            { severity: 'critical', hours: 6 },
            { severity: 'medium', hours: 2.5 },
            { severity: 'low', hours: 1 },
          ]}
          overheadHours={2.75}
        />
      </figcaption>
    </figure>
  );
}
