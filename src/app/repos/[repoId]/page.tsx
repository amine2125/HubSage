import type { Metadata } from 'next';
import Link from 'next/link';
import { MessagesSquare } from 'lucide-react';
import { CategoryBars } from '@/components/category-bars';
import { DebtLedger, LedgerKey } from '@/components/debt-ledger';
import { IndexingProgress } from '@/components/indexing-progress';
import { PullList } from '@/components/pull-list';
import { SeverityGlyph } from '@/components/severity';
import { getOverview, requirePageUser } from '@/server/data';
import { SEVERITY_LABEL, SEVERITY_ORDER } from '@/lib/severity';
import { formatHours, plural } from '@/lib/format';

export const metadata: Metadata = { title: 'Overview' };

export default async function RepoOverviewPage({ params }: { params: Promise<{ repoId: string }> }) {
  const { repoId } = await params;
  const user = await requirePageUser(`/repos/${repoId}`);
  const { repo, pulls, totals } = await getOverview(user, repoId);

  const completed = pulls.filter((p) => p.latest?.status === 'completed');
  const segments = completed.flatMap((p) => p.latest!.findings.map((f) => ({ severity: f.severity, hours: f.hours })));
  const findingHours = segments.reduce((n, s) => n + s.hours, 0);
  const overhead = Math.max(0, totals.debtHours - findingHours);
  const findingCount = SEVERITY_ORDER.reduce((n, s) => n + totals.findingsBySeverity[s], 0);
  const worstPull = [...completed].sort((a, b) => (b.latest!.debtHours ?? 0) - (a.latest!.debtHours ?? 0))[0];

  return (
    <div className="mx-auto max-w-[1180px] space-y-10 px-4 py-8 sm:px-8 lg:py-10">
      {repo.status !== 'ready' && (
        <IndexingProgress
          repoId={repo.id}
          initial={{ status: repo.status, filesTotal: repo.filesTotal, filesIndexed: repo.filesIndexed, indexError: repo.indexError }}
        />
      )}

      <section aria-labelledby="debt-heading" className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-12">
        <div>
          <h2 id="debt-heading" className="font-sans text-[0.9375rem] font-medium tracking-normal text-ink-2">
            Open debt in pull requests
          </h2>
          <p className="num mt-1 font-display text-[4.25rem] font-semibold leading-none tracking-[-0.045em] sm:text-[5.5rem]">
            {formatHours(totals.debtHours)}
            <span className="ml-1 text-[0.4em] font-medium tracking-[-0.02em] text-ink-3">hours</span>
          </p>
          <p className="mt-3 max-w-[46ch] text-ink-2">
            {totals.analyzed === 0
              ? 'No pull request has been analyzed yet. Open pull requests are reviewed once the index is ready.'
              : `Across ${plural(totals.analyzed, 'analyzed pull request')} and ${plural(findingCount, 'finding')}.${
                  worstPull ? ` #${worstPull.number} carries the most, at ${formatHours(worstPull.latest!.debtHours)} h.` : ''
                }`}
          </p>

          {segments.length > 0 && (
            <div className="mt-7">
              <DebtLedger
                size="lg"
                segments={segments}
                overheadHours={overhead}
                label={`${formatHours(totals.debtHours)} hours of debt: ${SEVERITY_ORDER.map(
                  (s) => `${totals.findingsBySeverity[s]} ${s} findings`,
                ).join(', ')}`}
              />
              <div className="mt-3">
                <LedgerKey withOverhead={overhead > 0} />
              </div>
            </div>
          )}
        </div>

        <div className="space-y-8 lg:border-l lg:border-line lg:pl-10">
          <div>
            <h2 className="font-sans text-[0.9375rem] font-medium tracking-normal text-ink-2">Findings by severity</h2>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              {SEVERITY_ORDER.map((s) => (
                <div key={s} className="rounded-[10px] bg-sunken px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-[0.8125rem] text-ink-2">
                    <SeverityGlyph severity={s} />
                    {SEVERITY_LABEL[s]}
                  </dt>
                  <dd className="num mt-0.5 font-display text-2xl font-semibold">{totals.findingsBySeverity[s]}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h2 className="font-sans text-[0.9375rem] font-medium tracking-normal text-ink-2">Hours by category</h2>
            <div className="mt-3">
              <CategoryBars data={totals.findingsByCategory} />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="pulls-heading">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 id="pulls-heading" className="text-xl font-semibold">
              Open pull requests
            </h2>
            <p className="mt-1 text-sm text-ink-3">Each new commit is reviewed against the indexed code.</p>
          </div>
          <Link href={`/repos/${repo.id}/ask`} className="btn btn-quiet btn-sm hidden sm:inline-flex">
            <MessagesSquare className="size-4" aria-hidden="true" />
            Ask about this code
          </Link>
        </div>
        {pulls.length > 0 ? (
          <PullList repoId={repo.id} pulls={pulls} />
        ) : (
          <div className="panel px-5 py-10 text-center">
            <p className="font-medium">No open pull requests</p>
            <p className="mx-auto mt-1 max-w-[44ch] text-sm text-ink-3">
              Open one on GitHub, or add the webhook at <span className="font-mono text-[0.8125rem]">/api/webhooks/github</span> so new pull requests are reviewed automatically.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
