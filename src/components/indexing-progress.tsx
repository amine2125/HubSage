'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { RepoView } from '@/lib/types';
import { formatInt } from '@/lib/format';

type Status = Pick<RepoView, 'status' | 'filesTotal' | 'filesIndexed' | 'indexError'>;

/** Polls indexing status and refreshes the page once the index is ready. */
export function IndexingProgress({ repoId, initial }: { repoId: string; initial: Status }) {
  const router = useRouter();
  const [s, setS] = useState(initial);

  useEffect(() => {
    if (s.status === 'ready' || s.status === 'failed') return;
    const timer = setInterval(async () => {
      const res = await fetch(`/api/repos/${repoId}/status`, { cache: 'no-store' }).catch(() => null);
      if (!res?.ok) return;
      const next = (await res.json()) as Status;
      setS(next);
      if (next.status === 'ready' || next.status === 'failed') router.refresh();
    }, 2500);
    return () => clearInterval(timer);
  }, [repoId, router, s.status]);

  if (s.status === 'failed') {
    return (
      <div role="alert" className="panel border-[color-mix(in_oklab,var(--danger)_40%,var(--line))] p-5">
        <p className="font-semibold">Indexing stopped</p>
        <p className="mt-1 text-sm text-ink-2">{s.indexError ?? 'The repository could not be read.'} Use Sync to try again.</p>
      </div>
    );
  }
  if (s.status === 'ready') return null;

  const pct = s.filesTotal ? Math.round((s.filesIndexed / s.filesTotal) * 100) : 0;
  return (
    <div className="panel p-5">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-semibold">{s.status === 'queued' ? 'Waiting for a worker…' : 'Reading the code…'}</p>
        <p className="num text-sm text-ink-2" aria-live="polite">
          {s.filesTotal ? `${formatInt(s.filesIndexed)} of ${formatInt(s.filesTotal)} files` : 'Downloading…'}
        </p>
      </div>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-sunken"
        role="progressbar"
        aria-label="Indexing progress"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-full bg-accent transition-[width] duration-700 ease-out" style={{ width: `${Math.max(pct, 2)}%` }} />
      </div>
      <p className="mt-3 text-sm text-ink-3">
        Open pull requests are analyzed as soon as the index is ready. You can leave this page.
      </p>
    </div>
  );
}
