import { History } from 'lucide-react';
import type { ConversationView, MessageView, RepoView } from '@/lib/types';
import { ChatPanel } from './chat-panel';
import { ConversationList } from './conversation-list';

const SUGGESTIONS = [
  'Give me a map of this codebase: main modules and how they connect',
  'Where is authentication handled, and what does it check?',
  'Which parts of the code look the most fragile?',
  'How do I run the tests locally?',
];

export function AskView({
  repo,
  conversations,
  conversationId,
  messages,
}: {
  repo: RepoView;
  conversations: ConversationView[];
  conversationId?: string;
  messages?: MessageView[];
}) {
  const ready = repo.status === 'ready' || Boolean(repo.indexedSha);
  return (
    <div className="mx-auto grid max-w-[1180px] gap-6 px-4 sm:px-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
      <aside className="hidden pt-8 lg:block">
        <div className="sticky top-6">
          <ConversationList repoId={repo.id} conversations={conversations} />
        </div>
      </aside>

      <div className="min-w-0">
        <details className="group mt-4 rounded-[12px] border border-line bg-surface lg:hidden">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <History className="size-4 text-ink-3" aria-hidden="true" />
            Conversations
            <span className="num ml-auto text-ink-3">{conversations.length}</span>
          </summary>
          <div className="border-t border-line p-3">
            <ConversationList repoId={repo.id} conversations={conversations} />
          </div>
        </details>

        {ready ? (
          <ChatPanel
            key={conversationId ?? 'new'}
            repoId={repo.id}
            repoName={repo.name}
            conversationId={conversationId}
            initialMessages={messages}
            suggestions={SUGGESTIONS}
          />
        ) : (
          <div className="mx-auto max-w-[44rem] py-16 text-center">
            <h2 className="text-2xl font-semibold">The index is still being built</h2>
            <p className="mt-2 text-ink-2">Questions open as soon as the code has been read. Progress is on the Overview tab.</p>
          </div>
        )}
      </div>
    </div>
  );
}
