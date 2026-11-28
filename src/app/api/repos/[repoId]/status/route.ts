import { demoRepos } from '@/server/demo/fixtures';
import { isDemo } from '@/server/env';
import { HttpError, handler, json, requireRepoAccess } from '@/server/http';
import { getRepo } from '@/server/store';

type Ctx = { params: Promise<{ repoId: string }> };

export const GET = handler(async (_req: Request, { params }: Ctx) => {
  const { repoId } = await params;
  await requireRepoAccess(repoId);
  const repo = isDemo() ? demoRepos.find((r) => r.id === repoId) : await getRepo(repoId);
  if (!repo) throw new HttpError(404, 'Repository not found.');
  const { status, filesTotal, filesIndexed, indexError, lastIndexedAt } = repo;
  return json({ status, filesTotal, filesIndexed, indexError, lastIndexedAt }, { headers: { 'Cache-Control': 'no-store' } });
});
