'use client';

import { memo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { highlight } from 'sugar-high';
import type { SourceView } from '@/lib/types';

/** Turns [n] citations into links, outside fenced code only. */
function linkCitations(text: string, sources: SourceView[]): string {
  const ids = new Set(sources.map((s) => s.id));
  return text
    .split(/(```[\s\S]*?(?:```|$))/g)
    .map((part, i) => (i % 2 === 1 ? part : part.replace(/\[(\d{1,2})\](?!\()/g, (m, n) => (ids.has(Number(n)) ? `[${n}](#source-${n})` : m))))
    .join('');
}

const HIGHLIGHTED = new Set(['ts', 'tsx', 'js', 'jsx', 'javascript', 'typescript', 'json', 'py', 'python', 'go', 'rust', 'java', 'c', 'cpp', 'cs', 'php', 'rb', 'swift', 'kotlin', 'sql', '']);

function components(sources: SourceView[]): Components {
  return {
    a({ href, children }) {
      const match = href?.match(/^#source-(\d+)$/);
      if (match) {
        const src = sources.find((s) => s.id === Number(match[1]));
        return (
          <a
            href={src?.url}
            target="_blank"
            rel="noreferrer"
            title={src ? `${src.path}, lines ${src.startLine}–${src.endLine}` : undefined}
            className="num mx-0.5 inline-grid h-[1.3rem] min-w-[1.3rem] place-items-center rounded-[6px] bg-accent-soft px-1 align-[0.1em] text-[0.72rem] font-semibold !text-accent !no-underline hover:bg-accent hover:!text-accent-ink"
          >
            {children}
          </a>
        );
      }
      return (
        <a href={href} target="_blank" rel="noreferrer">
          {children}
        </a>
      );
    },
    code({ className, children }) {
      const lang = /language-(\w+)/.exec(className ?? '')?.[1];
      const text = String(children ?? '');
      if (!lang && !text.includes('\n')) return <code>{children}</code>;
      if (HIGHLIGHTED.has(lang ?? '')) return <code dangerouslySetInnerHTML={{ __html: highlight(text.replace(/\n$/, '')) }} />;
      return <code>{children}</code>;
    },
  };
}

export const Markdown = memo(function Markdown({ text, sources }: { text: string; sources: SourceView[] }) {
  return (
    <div className="answer">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components(sources)} skipHtml>
        {linkCitations(text, sources)}
      </ReactMarkdown>
    </div>
  );
});
