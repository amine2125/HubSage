import type { Metadata } from 'next';
import { AskView } from '@/components/chat/ask-view';
import { getConversation, getRepo, listConversations, requirePageUser } from '@/server/data';

export const metadata: Metadata = { title: 'Ask' };

export default async function ConversationPage({ params }: { params: Promise<{ repoId: string; conversationId: string }> }) {
  const { repoId, conversationId } = await params;
  const user = await requirePageUser(`/repos/${repoId}/ask/${conversationId}`);
  const [repo, conversations, conversation] = await Promise.all([
    getRepo(user, repoId),
    listConversations(user, repoId),
    getConversation(user, repoId, conversationId),
  ]);
  return <AskView repo={repo} conversations={conversations} conversationId={conversation.id} messages={conversation.messages} />;
}
