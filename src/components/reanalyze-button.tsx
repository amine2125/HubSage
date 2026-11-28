'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Loader2, RotateCw } from 'lucide-react';

export function ReanalyzeButton({ repoId, number }: { repoId: string; number: number }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-2">
      {error && <span role="alert" className="text-sm text-[var(--danger)]">{error}</span>}
      <button
        type="button"
        className="btn btn-quiet btn-sm"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError(null);
          const res = await fetch(`/api/repos/${repoId}/pulls/${number}/analyze`, { method: 'POST' }).catch(() => null);
          if (!res?.ok) setError(((await res?.json().catch(() => null)) as { error?: string } | null)?.error ?? 'Could not start the analysis.');
          setPending(false);
          router.refresh();
        }}
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <RotateCw className="size-4" aria-hidden="true" />}
        {pending ? 'Starting…' : 'Analyze again'}
      </button>
    </div>
  );
}
