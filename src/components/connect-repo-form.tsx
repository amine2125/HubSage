'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';

export function ConnectRepoForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const router = useRouter();
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [, startTransition] = useTransition();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const url = String(new FormData(e.currentTarget).get('url') ?? '').trim();
    if (!url) {
      setError('Paste a repository URL, for example https://github.com/vercel/next.js.');
      return;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch('/api/repos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json().catch(() => ({}))) as { repoId?: string; error?: string };
      if (res.status === 401) {
        router.push(`/signin?callbackUrl=${encodeURIComponent('/')}`);
        return;
      }
      if (!res.ok || !data.repoId) throw new Error(data.error ?? 'The repository could not be connected.');
      startTransition(() => router.push(`/repos/${data.repoId}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The repository could not be connected.');
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="w-full">
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-ink-2">
        GitHub repository
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          name="url"
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="none"
          placeholder="https://github.com/owner/repo…"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          autoFocus={autoFocus}
          className="field min-w-0 flex-1"
        />
        <button type="submit" className="btn btn-primary h-12 sm:px-5" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {pending ? 'Connecting…' : 'Connect repository'}
        </button>
      </div>
      <p id={`${id}-error`} role="alert" aria-live="polite" className="mt-2 min-h-5 text-sm text-[var(--danger)]">
        {error}
      </p>
    </form>
  );
}
