import { isDemo } from '@/server/env';
import { GitHubClient } from '@/server/github/client';
import { HttpError, handler, json, requireRepoAccess } from '@/server/http';
import { enqueueAnalysis, enqueueIngest } from '@/server/queue';
import { createRun, getRepo, upsertPull } from '@/server/store';
import { githubTokenFor } from '@/server/tokens';

type Ctx = { params: Promise<{ repoId: string }> };

/** Re-indexes the default branch and queues an analysis for each open pull request with a new head commit. */
export const POST = handler(async (_req: Request, { params }: Ctx) => {
  const { repoId } = await params;
  const user = await requireRepoAccess(repoId);
  if (isDemo()) return json({ queued: 0 });

  const repo = await getRepo(repoId);
  if (!repo) throw new HttpError(404, 'Repository not found.');
  if (repo.status !== 'indexing') await enqueueIngest({ repoId, userId: user.id });

  const gh = new GitHubClient(await githubTokenFor(user.id, repoId));
  let queued = 0;
  for (const pr of await gh.openPulls(repo.owner, repo.name, 30)) {
    const runId = await createRun(await upsertPull(repoId, pr), pr.headSha, 'manual');
    if (runId) {
      await enqueueAnalysis({ runId, userId: user.id });
      queued++;
    }
  }
  return json({ queued }, { status: 202 });
});
