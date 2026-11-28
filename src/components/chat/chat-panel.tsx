'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowUp, FileCode2, Loader2, Square } from 'lucide-react';
import type { ChatEvent, MessageView, SourceView } from '@/lib/types';
import { cn } from '@/lib/format';
import { BrandMark } from '../brand';
import { Markdown } from './markdown';

interface Props {
  repoId: string;
  repoName: string;
  conversationId?: string;
  initialMessages?: MessageView[];
  pullNumber?: number;
  suggestions: string[];
  /** Compact panels (pull request side panel) stay on the page instead of navigating. */
  compact?: boolean;
}

function Sources({ sources }: { sources: SourceView[] }) {
  if (sources.length === 0) return null;
  return (
    <div className="mt-4">
      <p className="text-[0.8125rem] font-medium text-ink-3">Sources</p>
      <ol className="mt-1.5 flex flex-wrap gap-1.5">
        {sources.map((s) => (
          <li key={s.id} id={`source-${s.id}`}>
            <a
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex max-w-full items-center gap-1.5 rounded-[8px] border border-line bg-surface px-2 py-1 text-[0.78rem] transition-colors hover:border-line-strong hover:bg-sunken"
            >
              <span className="num font-semibold text-accent">{s.id}</span>
              <FileCode2 className="size-3.5 shrink-0 text-ink-3" aria-hidden="true" />
              <span className="truncate font-mono text-ink-2" translate="no">
                {s.path.split('/').slice(-2).join('/')}
              </span>
              <span className="num shrink-0 text-ink-3">
                {s.startLine}–{s.endLine}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ChatPanel({ repoId, repoName, conversationId: initialId, initialMessages = [], pullNumber, suggestions, compact = false }: Props) {
  const router = useRouter();
  const inputId = useId();
  const [messages, setMessages] = useState<MessageView[]>(initialMessages);
  const [conversationId, setConversationId] = useState(initialId);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: messages.length > 2 ? 'smooth' : 'auto' });
  }, [messages]);

  const send = useCallback(
    async (text: string) => {
      const question = text.trim();
      if (!question || busy) return;
      setError(null);
      setInput('');
      setBusy(true);
      const userMsg: MessageView = { id: `u-${Date.now()}`, role: 'user', content: question, sources: [] };
      const draftId = `a-${Date.now()}`;
      setMessages((m) => [...m, userMsg, { id: draftId, role: 'assistant', content: '', sources: [] }]);

      const controller = new AbortController();
      abortRef.current = controller;
      let createdId: string | undefined;
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ repoId, conversationId, pullNumber, message: question }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error ?? 'The question could not be sent.');
        }
        const isDemo = res.headers.get('x-hubsage-demo') === '1';
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            if (!line.trim()) continue;
            const event = JSON.parse(line) as ChatEvent;
            if (event.type === 'start') {
              if (!conversationId) createdId = event.conversationId;
              setConversationId(event.conversationId);
              setMessages((m) => m.map((x) => (x.id === draftId ? { ...x, sources: event.sources } : x)));
            } else if (event.type === 'delta') {
              setMessages((m) => m.map((x) => (x.id === draftId ? { ...x, content: x.content + event.text } : x)));
            } else if (event.type === 'error') {
              setError(event.message);
            }
          }
        }
        if (isDemo) {
          // Demo answers are not persisted: stay on the page.
        } else if (createdId && !compact) router.replace(`/repos/${repoId}/ask/${createdId}`, { scroll: false });
        else router.refresh();
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError(err instanceof Error ? err.message : 'The question could not be sent.');
          setMessages((m) => m.filter((x) => x.id !== draftId || x.content));
        }
      } finally {
        setBusy(false);
        abortRef.current = null;
        textareaRef.current?.focus();
      }
    },
    [busy, compact, conversationId, pullNumber, repoId, router],
  );

  const empty = messages.length === 0;

  return (
    <div className={cn('flex min-h-0 flex-col', compact ? 'h-full' : 'min-h-[calc(100dvh-14rem)]')}>
      <div className={cn('min-h-0 flex-1', compact && 'overflow-y-auto overscroll-contain px-4 pt-4')} aria-live="polite" aria-busy={busy}>
        {empty ? (
          <div className={cn(compact ? 'py-2' : 'mx-auto max-w-[44rem] pb-10 pt-6 sm:pt-12')}>
            {!compact && (
              <>
                <h2 className="text-[1.75rem] font-semibold leading-tight sm:text-[2.1rem]">
                  {pullNumber ? `Ask about #${pullNumber}` : <>Ask anything about <span translate="no">{repoName}</span></>}
                </h2>
                <p className="mt-2 max-w-[52ch] text-ink-2">
                  Answers come from the indexed code and cite the exact lines they rely on.
                </p>
              </>
            )}
            <ul className={cn('grid gap-2', compact ? 'mt-0' : 'mt-7 sm:grid-cols-2')}>
              {suggestions.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => send(s)}
                    className="h-full w-full rounded-[10px] border border-line bg-surface px-3.5 py-3 text-left text-[0.9375rem] leading-snug text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ol className={cn('space-y-7', !compact && 'mx-auto max-w-[44rem] pb-6 pt-6')}>
            {messages.map((m) =>
              m.role === 'user' ? (
                <li key={m.id} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-[14px] rounded-br-[5px] bg-ink px-4 py-2.5 text-[0.9375rem] text-bg">
                    {m.content}
                  </p>
                </li>
              ) : (
                <li key={m.id} className="flex gap-3">
                  <span className="mt-1 hidden sm:block">
                    <BrandMark size={18} />
                  </span>
                  <div className="min-w-0 flex-1 text-[0.9375rem]">
                    {m.content ? (
                      <Markdown text={m.content} sources={m.sources} />
                    ) : (
                      <p className="inline-flex items-center gap-2 text-ink-3">
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        Reading the code…
                      </p>
                    )}
                    {m.content && <Sources sources={m.sources} />}
                  </div>
                </li>
              ),
            )}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
        className={cn(
          'sticky bottom-0 bg-gradient-to-t from-bg from-70% to-transparent pt-4',
          compact ? 'from-surface px-4 pb-4' : 'bottom-[calc(4.25rem+env(safe-area-inset-bottom))] mx-auto w-full max-w-[44rem] pb-4 lg:bottom-0 lg:pb-6',
        )}
      >
        {error && (
          <p role="alert" className="mb-2 text-sm text-[var(--danger)]">
            {error}
          </p>
        )}
        <div className="flex items-end gap-2 rounded-[14px] border border-line-strong bg-surface p-1.5 pl-3.5 shadow-[var(--shadow-pop)] transition-colors focus-within:border-accent">
          <label htmlFor={inputId} className="sr-only">
            Question
          </label>
          <textarea
            id={inputId}
            ref={textareaRef}
            rows={1}
            value={input}
            maxLength={4000}
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send(input);
              }
            }}
            placeholder={pullNumber ? `Ask about #${pullNumber}…` : 'Ask about the code…'}
            className="max-h-[180px] min-h-[2.5rem] flex-1 resize-none bg-transparent py-2 text-base leading-6 outline-none placeholder:text-ink-3 focus-visible:outline-none"
          />
          {busy ? (
            <button type="button" onClick={() => abortRef.current?.abort()} className="btn size-10 min-h-0 rounded-[10px] bg-sunken p-0 text-ink" aria-label="Stop answering">
              <Square className="size-3.5 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" disabled={!input.trim()} className="btn btn-primary size-10 min-h-0 rounded-[10px] p-0" aria-label="Send question">
              <ArrowUp className="size-[18px]" aria-hidden="true" />
            </button>
          )}
        </div>
        {!compact && <p className="mt-2 text-center text-[0.75rem] text-ink-3">AI answers can be wrong. Check the cited lines.</p>}
      </form>
    </div>
  );
}
