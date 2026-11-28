import type { Metadata } from 'next';
import { AskView } from '@/components/chat/ask-view';
import { getRepo, listConversations, requirePageUser } from '@/server/data';

export const metadata: Metadata = { title: 'Ask' };

export default async function AskPage({ params }: { params: Promise<{ repoId: string }> }) {
  const { repoId } = await params;
  const user = await requirePageUser(`/repos/${repoId}/ask`);
  const [repo, conversations] = await Promise.all([getRepo(user, repoId), listConversations(user, repoId)]);
  return <AskView repo={repo} conversations={conversations} />;
}
