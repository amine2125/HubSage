import Link from 'next/link';
import { Brand } from '@/components/brand';
import { ConnectRepoForm } from '@/components/connect-repo-form';
import { HeroPreview } from '@/components/hero-preview';
import { RepoStatusDot, repoStatusLabel } from '@/components/repo-status';
import { UserMenu } from '@/components/user-menu';
import { currentUser } from '@/server/auth';
import { listRepos } from '@/server/data';
import { formatInt, timeAgo } from '@/lib/format';

export default async function HomePage() {
  const user = await currentUser();
  const repos = user ? await listRepos(user) : [];

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <Brand />
        {user ? (
          <div className="w-56 max-w-[60vw]">
            <UserMenu user={user} />
          </div>
        ) : (
          <Link href="/signin" className="btn btn-quiet btn-sm">
            Sign in
          </Link>
        )}
      </header>

      <main id="main">
        <section className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 pb-16 pt-8 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:pb-24 lg:pt-14">
          <div className="enter max-w-[34rem]">
            <h1 className="text-[2.5rem] font-semibold leading-[1.02] sm:text-[3.4rem] lg:text-[3.85rem]">
              Know what a pull request costs before you merge it.
            </h1>
            <p className="mt-5 max-w-[32rem] text-[1.0625rem] leading-relaxed text-ink-2">
              HubSage reads your whole repository, reviews each pull request against it, and prices the debt it adds in hours.
              Ask anything about the code and get answers with line-level sources.
            </p>

            <div id="connect" className="mt-8 scroll-mt-24">
              {user ? (
                <ConnectRepoForm />
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link href="/signin" className="btn btn-primary h-12 px-5">
                    Continue with GitHub
                  </Link>
                  <p className="text-sm text-ink-3">Works with private repositories.</p>
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <HeroPreview />
          </div>
        </section>

        {user && (
          <section aria-labelledby="repos-heading" className="mx-auto max-w-[1200px] px-4 pb-20 sm:px-6">
            <h2 id="repos-heading" className="text-2xl font-semibold">
              Your repositories
            </h2>
            {repos.length === 0 ? (
              <p className="mt-3 text-ink-2">Connect a repository above. Indexing a mid-sized codebase takes a few minutes.</p>
            ) : (
              <ul className="panel mt-5 divide-y divide-line overflow-hidden">
                {repos.map((r) => (
                  <li key={r.id}>
                    <Link href={`/repos/${r.id}`} className="row-link flex items-center gap-4 px-4 py-4 sm:px-5">
                      <RepoStatusDot status={r.status} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium" translate="no">
                          {r.fullName}
                        </p>
                        {r.description && <p className="mt-0.5 truncate text-sm text-ink-3">{r.description}</p>}
                      </div>
                      <div className="hidden shrink-0 text-right text-sm sm:block">
                        <p className="text-ink-2">{repoStatusLabel(r)}</p>
                        <p className="num text-ink-3">
                          {r.status === 'ready' ? `${formatInt(r.filesIndexed)} files, ${timeAgo(r.lastIndexedAt)}` : `${formatInt(r.filesIndexed)} of ${formatInt(r.filesTotal)} files`}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section aria-labelledby="how-heading" className="border-t border-line bg-surface/50">
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:py-20">
            <h2 id="how-heading" className="max-w-[24ch] text-[1.75rem] font-semibold leading-tight sm:text-[2.1rem]">
              From repository URL to priced pull requests in three steps
            </h2>
            <ol className="mt-10 grid gap-8 sm:grid-cols-3 sm:gap-10">
              {[
                ['Connect a repository', 'Paste its GitHub URL. Your GitHub sign-in decides what HubSage can read, private repositories included.'],
                ['HubSage indexes the code', 'Source files are split into passages and embedded, so questions and reviews can find the code that matters.'],
                ['Pull requests get priced', 'Every new commit on an open pull request gets findings with citations and an hour estimate with its range.'],
              ].map(([title, body], i) => (
                <li key={title} className="border-t-2 border-ink pt-4">
                  <p className="num font-display text-sm font-semibold text-ink-3">Step {i + 1}</p>
                  <h3 className="mt-1 text-lg font-semibold tracking-[-0.01em]">{title}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-8 text-sm text-ink-3 sm:flex-row sm:justify-between sm:px-6">
        <p>HubSage estimates are a starting point for planning, not a quote.</p>
        <a href="https://github.com/amine2125/HubSage" className="link">
          Source on GitHub
        </a>
      </footer>
    </div>
  );
}
