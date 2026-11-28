import Link from 'next/link';
import { FolderGit2, MessagesSquare, Plus, Rows3 } from 'lucide-react';
import type { SessionUser } from '@/server/auth';
import type { RepoView } from '@/lib/types';
import { Brand } from './brand';
import { NavLink } from './nav-link';
import { RepoStatusDot, repoStatusLabel } from './repo-status';
import { UserMenu } from './user-menu';

/**
 * Desktop: a quiet left rail with the repositories you follow.
 * Phone: a top bar and a bottom tab bar (three destinations).
 */
export function AppShell({
  user,
  repos,
  currentRepoId,
  children,
}: {
  user: SessionUser;
  repos: RepoView[];
  currentRepoId?: string;
  children: React.ReactNode;
}) {
  const current = repos.find((r) => r.id === currentRepoId);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface/60 px-4 py-5 lg:flex">
        <div className="px-2">
          <Brand />
        </div>

        <nav aria-label="Repositories" className="mt-8 flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between px-2">
            <h2 className="font-sans text-[0.8125rem] font-semibold tracking-normal text-ink-3">Repositories</h2>
            <Link href="/#connect" className="btn btn-sm -mr-2 px-2 text-ink-2 hover:bg-sunken" aria-label="Connect a repository">
              <Plus className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="mt-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto">
            {repos.map((r) => (
              <li key={r.id}>
                <NavLink
                  href={`/repos/${r.id}`}
                  className="row-link group flex items-center gap-3 rounded-[10px] px-2 py-2"
                  activeClassName="bg-sunken ring-1 ring-inset ring-line"
                >
                  <RepoStatusDot status={r.status} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.9375rem] font-medium" translate="no">
                      {r.name}
                    </span>
                    <span className="block truncate text-[0.8125rem] text-ink-3">
                      {r.status === 'ready' ? r.owner : repoStatusLabel(r)}
                      {r.status === 'ready' && <span className="sr-only">, indexed</span>}
                    </span>
                  </span>
                </NavLink>
              </li>
            ))}
            {repos.length === 0 && <li className="px-2 py-2 text-sm text-ink-3">No repositories yet.</li>}
          </ul>
        </nav>

        <div className="mt-4 border-t border-line pt-4">
          <UserMenu user={user} />
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col pb-[calc(4.25rem+env(safe-area-inset-bottom))] lg:pb-0">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur-md lg:hidden">
          <Brand />
          {current && (
            <span className="min-w-0 truncate text-sm text-ink-3" translate="no">
              / {current.name}
            </span>
          )}
          <div className="ml-auto">
            <UserMenu user={user} compact />
          </div>
        </header>

        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>

        {current && (
          <nav
            aria-label="Sections"
            className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-line bg-surface/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
          >
            {[
              { href: `/repos/${current.id}`, label: 'Overview', icon: Rows3, exact: true, also: [`/repos/${current.id}/pulls`] },
              { href: `/repos/${current.id}/ask`, label: 'Ask', icon: MessagesSquare, exact: false, also: [] },
              { href: '/', label: 'Repositories', icon: FolderGit2, exact: true, also: [] },
            ].map(({ href, label, icon: Icon, exact, also }) => (
              <NavLink
                key={href}
                href={href}
                exact={exact}
                also={also}
                className="flex h-[4.25rem] flex-col items-center justify-center gap-1 text-[0.75rem] font-medium text-ink-3"
                activeClassName="text-accent"
              >
                <Icon className="size-[22px]" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
