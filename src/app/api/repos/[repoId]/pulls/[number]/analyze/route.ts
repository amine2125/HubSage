import { isDemo } from '@/server/env';
import { GitHubClient } from '@/server/github/client';
import { HttpError, handler, json, requireRepoAccess } from '@/server/http';
import { enqueueAnalysis } from '@/server/queue';
import { createRun, getRepo, upsertPull } from '@/server/store';
import { githubTokenFor } from '@/server/tokens';

type Ctx = { params: Promise<{ repoId: string; number: string }> };

/** Runs a fresh analysis of one pull request, even if its head commit was already reviewed. */
export const POST = handler(async (_req: Request, { params }: Ctx) => {
  const { repoId, number: raw } = await params;
  const user = await requireRepoAccess(repoId);
  const number = Number(raw);
  if (!Number.isInteger(number) || number < 1) throw new HttpError(400, 'Invalid pull request number.');
  if (isDemo()) return json({ runId: 'demo' }, { status: 202 });

  const repo = await getRepo(repoId);
  if (!repo) throw new HttpError(404, 'Repository not found.');
  const gh = new GitHubClient(await githubTokenFor(user.id, repoId));
  const pr = await gh.pull(repo.owner, repo.name, number);
  const runId = await createRun(await upsertPull(repoId, pr), pr.headSha, 'manual', undefined, { force: true });
  if (!runId) throw new HttpError(409, 'An analysis is already queued for this pull request.');
  await enqueueAnalysis({ runId, userId: user.id });
  return json({ runId }, { status: 202 });
});
