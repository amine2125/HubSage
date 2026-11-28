import { z } from 'zod';
import { demoRepo } from '@/server/demo/fixtures';
import { isDemo } from '@/server/env';
import { GitHubClient } from '@/server/github/client';
import { parseRepoRef } from '@/server/github/repo-url';
import { HttpError, handler, json, readJson, requireUser } from '@/server/http';
import { enqueueIngest } from '@/server/queue';
import { addMember, upsertRepo } from '@/server/store';
import { githubTokenFor } from '@/server/tokens';

const body = z.object({ url: z.string().min(1, 'Paste a repository URL.').max(300) });

/** Connects a repository: checks the user can read it on GitHub, then queues indexing. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const { url } = await readJson(req, body);
  const ref = parseRepoRef(url);
  if (!ref) throw new HttpError(400, 'Use a GitHub repository URL like https://github.com/owner/repo.');
  if (isDemo()) return json({ repoId: demoRepo.id });

  const gh = new GitHubClient(await githubTokenFor(user.id));
  const meta = await gh.repo(ref.owner, ref.name).catch((e: { status?: number }) => {
    if (e.status === 404) throw new HttpError(404, `No repository at ${ref.owner}/${ref.name}, or your GitHub account cannot read it.`);
    throw e;
  });

  const repo = await upsertRepo(meta);
  await addMember(user.id, repo.id);
  if (repo.status !== 'indexing') await enqueueIngest({ repoId: repo.id, userId: user.id });
  return json({ repoId: repo.id }, { status: 202 });
});
