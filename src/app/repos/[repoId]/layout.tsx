import { AppShell } from '@/components/app-shell';
import { RepoHeader } from '@/components/repo-header';
import { getRepo, listRepos, requirePageUser } from '@/server/data';

export default async function RepoLayout({ children, params }: { children: React.ReactNode; params: Promise<{ repoId: string }> }) {
  const { repoId } = await params;
  const user = await requirePageUser(`/repos/${repoId}`);
  const [repo, repos] = await Promise.all([getRepo(user, repoId), listRepos(user)]);

  return (
    <AppShell user={user} repos={repos} currentRepoId={repo.id}>
      <RepoHeader repo={repo} />
      {children}
    </AppShell>
  );
}
