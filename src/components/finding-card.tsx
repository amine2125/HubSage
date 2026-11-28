import { ChevronRight, FileCode2 } from 'lucide-react';
import type { FindingView } from '@/lib/types';
import { CATEGORY_LABEL } from '@/lib/severity';
import { formatHours } from '@/lib/format';
import { SeverityBadge } from './severity';

export function FindingCard({ finding, blobBase }: { finding: FindingView; blobBase: string }) {
  return (
    <article className="panel p-4 sm:p-5" aria-labelledby={`finding-${finding.id}`}>
      <div className="flex items-center gap-3">
        <SeverityBadge severity={finding.severity} />
        <span className="text-[0.8125rem] text-ink-3">{CATEGORY_LABEL[finding.category]}</span>
        <span className="num ml-auto font-display text-lg font-semibold tracking-[-0.02em]">
          {formatHours(finding.hours)}
          <span className="ml-0.5 text-sm font-medium text-ink-3">h</span>
        </span>
      </div>
      <h3 id={`finding-${finding.id}`} className="mt-2 font-sans text-[1.0625rem] font-semibold leading-snug tracking-[-0.01em]">
        {finding.title}
      </h3>
      <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">{finding.detail}</p>

      {finding.citations.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {finding.citations.map((c) => (
            <li key={`${c.path}:${c.startLine}`}>
              <a
                href={`${blobBase}/${c.path.split('/').map(encodeURIComponent).join('/')}#L${c.startLine}-L${c.endLine}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex max-w-full items-center gap-1.5 rounded-[8px] bg-sunken px-2 py-1 font-mono text-[0.75rem] text-ink-2 transition-colors hover:bg-accent-soft hover:text-accent"
                translate="no"
              >
                <FileCode2 className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{c.path}</span>
                <span className="num shrink-0 text-ink-3">:{c.startLine}{c.endLine !== c.startLine ? `–${c.endLine}` : ''}</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {finding.suggestion && (
        <details className="group mt-3 border-t border-line pt-3">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-sm font-medium text-accent [&::-webkit-details-marker]:hidden">
            <ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden="true" />
            How to fix it
          </summary>
          <p className="mt-2 pl-5 text-[0.9375rem] leading-relaxed text-ink-2">{finding.suggestion}</p>
        </details>
      )}
    </article>
  );
}
