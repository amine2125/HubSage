import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, GitPullRequest, Loader2 } from 'lucide-react';
import { ChatPanel } from '@/components/chat/chat-panel';
import { DebtLedger, LedgerKey } from '@/components/debt-ledger';
import { FindingCard } from '@/components/finding-card';
import { RangeBar } from '@/components/range-bar';
import { ReanalyzeButton } from '@/components/reanalyze-button';
import { RunPoller } from '@/components/run-poller';
import { getPullDetail, requirePageUser } from '@/server/data';
import { SEVERITY_ORDER } from '@/lib/severity';
import { formatHours, plural, shortSha, timeAgo } from '@/lib/format';

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }): Promise<Metadata> {
  const { number } = await params;
  return { title: `#${number}` };
}

const CONFIDENCE: Record<string, string> = {
  high: 'High confidence',
  medium: 'Medium confidence',
  low: 'Low confidence',
};

export default async function PullPage({ params }: { params: Promise<{ repoId: string; number: string }> }) {
  const { repoId, number: raw } = await params;
  const number = Number(raw);
  if (!Number.isInteger(number) || number < 1) notFound();
  const user = await requirePageUser(`/repos/${repoId}/pulls/${raw}`);
  const { repo, pull, run } = await getPullDetail(user, repoId, number);

  const pending = run?.status === 'queued' || run?.status === 'running';
  const done = run?.status === 'completed';
  const findings = done ? [...run.findings].sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || b.hours - a.hours) : [];
  const findingHours = findings.reduce((n, f) => n + f.hours, 0);
  const blobBase = `https://github.com/${repo.fullName}/blob/${pull.headSha}`;

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-6 sm:px-8 lg:py-8">
      <RunPoller active={pending} />
      <Link href={`/repos/${repo.id}`} className="inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" />
        All pull requests
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-[48rem]">
          <h2 className="text-[1.6rem] font-semibold leading-tight sm:text-[2rem]">
            {pull.title} <span className="num font-normal text-ink-3">#{pull.number}</span>
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2">
            <span className="inline-flex items-center gap-1.5">
              <GitPullRequest className="size-4 text-[var(--add-ink)]" aria-hidden="true" />
              <span className="capitalize">{pull.state}</span>
            </span>
            <span translate="no">{pull.authorLogin}</span>
            <span>opened {timeAgo(pull.openedAt)}</span>
            <span className="num">
              <span className="text-[var(--add-ink)]">+{pull.additions}</span> <span className="text-[var(--del-ink)]">−{pull.deletions}</span> in{' '}
              {plural(pull.changedFiles, 'file')}
            </span>
            <span className="font-mono text-[0.8125rem] text-ink-3" translate="no">
              {shortSha(run?.headSha ?? pull.headSha)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a href={pull.url} target="_blank" rel="noreferrer" className="btn btn-quiet btn-sm">
            <ExternalLink className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Open on GitHub</span>
            <span className="sr-only sm:hidden">Open on GitHub</span>
          </a>
          {!pending && <ReanalyzeButton repoId={repo.id} number={pull.number} />}
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-8">
          {!run && (
            <div className="panel p-6">
              <p className="font-semibold">Not analyzed yet</p>
              <p className="mt-1 text-sm text-ink-2">Start an analysis to price the debt this pull request adds.</p>
            </div>
          )}

          {pending && (
            <div className="panel flex items-start gap-3 p-6" aria-live="polite">
              <Loader2 className="mt-0.5 size-5 animate-spin text-accent" aria-hidden="true" />
              <div>
                <p className="font-semibold">{run.status === 'queued' ? 'Waiting for a worker…' : 'Reviewing the diff against the codebase…'}</p>
                <p className="mt-1 text-sm text-ink-2">This usually takes under a minute. The page updates by itself.</p>
              </div>
            </div>
          )}

          {run?.status === 'failed' && (
            <div role="alert" className="panel p-6">
              <p className="font-semibold">The analysis did not finish</p>
              <p className="mt-1 text-sm text-ink-2">{run.error ?? 'Unknown error.'} Use Analyze again to retry.</p>
            </div>
          )}

          {done && (
            <>
              <section aria-labelledby="estimate-heading" className="panel overflow-hidden">
                <div className="grid gap-6 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-10 sm:p-6">
                  <div>
                    <h3 id="estimate-heading" className="font-sans text-[0.9375rem] font-medium tracking-normal text-ink-2">
                      Debt added
                    </h3>
                    <p className="num mt-1 font-display text-[3.6rem] font-semibold leading-none tracking-[-0.045em]">
                      {formatHours(run.debtHours)}
                      <span className="ml-1 text-[0.4em] font-medium tracking-[-0.02em] text-ink-3">hours</span>
                    </p>
                    {run.confidence && <p className="mt-2 text-sm text-ink-3">{CONFIDENCE[run.confidence]}</p>}
                  </div>
                  <div className="min-w-0 self-end">
                    <p className="mb-1 text-sm text-ink-2">Likely range</p>
                    <RangeBar low={run.debtLow ?? 0} point={run.debtHours ?? 0} high={run.debtHigh ?? 0} />
                  </div>
                </div>
                {findings.length > 0 && (
                  <div className="border-t border-line bg-sunken/50 px-5 py-4 sm:px-6">
                    <DebtLedger
                      segments={findings.map((f) => ({ severity: f.severity, hours: f.hours }))}
                      overheadHours={Math.max(0, (run.debtHours ?? 0) - findingHours)}
                      label={`${formatHours(run.debtHours)} hours across ${findings.length} findings`}
                    />
                    <div className="mt-3">
                      <LedgerKey withOverhead />
                    </div>
                  </div>
                )}
              </section>

              {run.summary && (
                <section aria-labelledby="summary-heading">
                  <h3 id="summary-heading" className="text-lg font-semibold">
                    What this change does
                  </h3>
                  <p className="mt-2 max-w-[68ch] leading-relaxed text-ink-2">{run.summary}</p>
                </section>
              )}

              <section aria-labelledby="findings-heading">
                <h3 id="findings-heading" className="text-lg font-semibold">
                  {findings.length ? plural(findings.length, 'finding') : 'No findings'}
                </h3>
                {findings.length === 0 ? (
                  <p className="mt-2 text-ink-2">Nothing in this change adds measurable debt.</p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {findings.map((f) => (
                      <FindingCard key={f.id} finding={f} blobBase={blobBase} />
                    ))}
                  </div>
                )}
              </section>

              <section aria-labelledby="method-heading" className="border-t border-line pt-6">
                <h3 id="method-heading" className="text-base font-semibold">
                  How the estimate was made
                </h3>
                <ul className="mt-2 space-y-1 text-sm text-ink-2">
                  {run.rationale.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                {run.contextFiles.length > 0 && (
                  <p className="mt-3 text-sm text-ink-3">
                    Compared with {plural(run.contextFiles.length, 'related file')} from the index:{' '}
                    <span className="font-mono text-[0.78rem] text-ink-2" translate="no">
                      {run.contextFiles.slice(0, 4).join(', ')}
                      {run.contextFiles.length > 4 ? ', …' : ''}
                    </span>
                  </p>
                )}
              </section>
            </>
          )}
        </div>

        <aside aria-label={`Ask about #${pull.number}`} className="lg:sticky lg:top-6 lg:self-start">
          <div className="panel flex h-[min(640px,calc(100dvh-3rem))] flex-col overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <h3 className="font-sans text-[0.9375rem] font-semibold tracking-normal">Ask about #{pull.number}</h3>
              <p className="text-[0.8125rem] text-ink-3">Uses this analysis and the indexed code.</p>
            </div>
            <div className="min-h-0 flex-1">
              <ChatPanel
                compact
                repoId={repo.id}
                repoName={repo.name}
                pullNumber={pull.number}
                suggestions={[
                  'Which finding should I fix first, and why?',
                  'Write the fix for the most severe finding',
                  'Is the estimate realistic for this team?',
                ]}
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
