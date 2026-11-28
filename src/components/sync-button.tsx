'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';

export function SyncButton({ repoId, disabled }: { repoId: string; disabled?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'pending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function sync() {
    setState('pending');
    const res = await fetch(`/api/repos/${repoId}/sync`, { method: 'POST' }).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) as { queued?: number; error?: string };
    if (!res?.ok) {
      setState('error');
      setMessage(data?.error ?? 'Sync failed. Try again.');
      return;
    }
    setState('done');
    setMessage(data.queued ? `Queued ${data.queued} analyses` : 'Up to date');
    router.refresh();
    setTimeout(() => setState('idle'), 4000);
  }

  return (
    <div className="flex items-center gap-2">
      <span aria-live="polite" className="sr-only text-sm text-ink-3 sm:not-sr-only">
        {state === 'done' || state === 'error' ? message : ''}
      </span>
      <button type="button" onClick={sync} disabled={disabled || state === 'pending'} className="btn btn-primary btn-sm">
        {state === 'pending' ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="size-4" aria-hidden="true" />}
        {state === 'pending' ? 'Syncing…' : 'Sync'}
      </button>
    </div>
  );
}
