import { ExternalLink, GitBranch } from 'lucide-react';
import type { RepoView } from '@/lib/types';
import { shortSha, timeAgo } from '@/lib/format';
import { NavLink } from './nav-link';
import { RepoStatusDot, repoStatusLabel } from './repo-status';
import { SyncButton } from './sync-button';

export function RepoHeader({ repo }: { repo: RepoView }) {
  const base = `/repos/${repo.id}`;
  return (
    <div className="border-b border-line">
      <div className="mx-auto max-w-[1180px] px-4 pt-6 sm:px-8 lg:pt-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm text-ink-3" translate="no">
              {repo.owner}
            </p>
            <h1 className="mt-0.5 truncate text-[1.9rem] font-semibold leading-tight sm:text-[2.25rem]" translate="no">
              {repo.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2">
              <span className="inline-flex items-center gap-1.5">
                <RepoStatusDot status={repo.status} />
                {repoStatusLabel(repo)}
                {repo.status === 'ready' && repo.lastIndexedAt && <span className="text-ink-3">{timeAgo(repo.lastIndexedAt)}</span>}
              </span>
              <span className="inline-flex items-center gap-1.5" translate="no">
                <GitBranch className="size-3.5 text-ink-3" aria-hidden="true" />
                {repo.defaultBranch}
                {repo.indexedSha && <span className="font-mono text-[0.8125rem] text-ink-3">{shortSha(repo.indexedSha)}</span>}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a href={repo.url} className="btn btn-quiet btn-sm" target="_blank" rel="noreferrer">
              <ExternalLink className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">GitHub</span>
              <span className="sr-only sm:hidden">Open on GitHub</span>
            </a>
            <SyncButton repoId={repo.id} disabled={repo.status === 'indexing' || repo.status === 'queued'} />
          </div>
        </div>

        <nav aria-label="Repository" className="-mb-px mt-6 hidden gap-6 lg:flex">
          {[
            { href: base, label: 'Overview', exact: true, also: [`${base}/pulls`] },
            { href: `${base}/ask`, label: 'Ask', exact: false, also: [] },
          ].map((t) => (
            <NavLink
              key={t.href}
              href={t.href}
              exact={t.exact}
              also={t.also}
              className="border-b-2 border-transparent pb-3 text-[0.9375rem] font-medium text-ink-3 transition-colors hover:text-ink"
              activeClassName="!border-ink !text-ink"
            >
              {t.label}
            </NavLink>
          ))}
        </nav>
        <div className="h-5 lg:hidden" />
      </div>
    </div>
  );
}
