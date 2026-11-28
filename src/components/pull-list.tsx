import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import type { PullView } from '@/lib/types';
import { formatHours, timeAgo } from '@/lib/format';
import { worstSeverity } from '@/lib/severity';
import { SeverityBadge } from './severity';

function DebtCell({ pull }: { pull: PullView }) {
  const run = pull.latest;
  if (!run) return <span className="text-sm text-ink-3">Not analyzed</span>;
  if (run.status === 'queued' || run.status === 'running') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-ink-2">
        <Loader2 className="size-3.5 animate-spin text-accent" aria-hidden="true" />
        {run.status === 'queued' ? 'Queued…' : 'Analyzing…'}
      </span>
    );
  }
  if (run.status === 'failed') return <span className="text-sm text-[var(--danger)]">Analysis failed</span>;
  return (
    <span className="text-right">
      <span className="num block font-display text-[1.35rem] font-semibold leading-none tracking-[-0.02em]">
        {formatHours(run.debtHours)}
        <span className="ml-0.5 text-[0.9rem] font-medium text-ink-3">h</span>
      </span>
      <span className="num mt-1 block text-[0.8125rem] text-ink-3">
        {formatHours(run.debtLow)}–{formatHours(run.debtHigh)} h
      </span>
    </span>
  );
}

export function PullList({ repoId, pulls }: { repoId: string; pulls: PullView[] }) {
  return (
    <ul className="panel divide-y divide-line overflow-hidden">
      {pulls.map((p) => {
        const worst = p.latest?.status === 'completed' ? worstSeverity(p.latest.findings) : null;
        const count = p.latest?.findings.length ?? 0;
        return (
          <li key={p.id}>
            <Link href={`/repos/${repoId}/pulls/${p.number}`} className="row-link flex items-center gap-4 px-4 py-4 sm:px-5">
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[0.9375rem] font-medium leading-snug sm:truncate sm:text-base">
                  {p.title} <span className="num font-normal text-ink-3">#{p.number}</span>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-ink-3">
                  {worst && <SeverityBadge severity={worst} />}
                  {count > 0 && <span>{count === 1 ? '1 finding' : `${count} findings`}</span>}
                  <span translate="no">{p.authorLogin}</span>
                  <span>{timeAgo(p.openedAt)}</span>
                  <span className="num hidden sm:inline">
                    <span className="text-[var(--add-ink)]">+{p.additions}</span> <span className="text-[var(--del-ink)]">−{p.deletions}</span>
                  </span>
                </div>
              </div>
              <div className="shrink-0">
                <DebtCell pull={p} />
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
