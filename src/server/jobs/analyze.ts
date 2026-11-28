import { analyzePullRequest } from '../analysis/analyze';
import { GitHubClient } from '../github/client';
import { completeRun, failRun, getRunContext, markRunRunning, updatePullStats } from '../store';
import { githubTokenFor } from '../tokens';

/** Runs one queued analysis. Throws so BullMQ can retry; the run is marked failed on the last attempt. */
export async function runAnalysis(runId: string, userId: string | null, { finalAttempt = true } = {}) {
  const ctx = await getRunContext(runId);
  if (!ctx) return; // run deleted with its pull request
  if (ctx.status === 'completed') return;

  await markRunRunning(runId);
  try {
    const gh = new GitHubClient(await githubTokenFor(userId, ctx.repoId));
    const [detail, diff] = await Promise.all([
      gh.pull(ctx.repoOwner, ctx.repoName, ctx.pullNumber),
      gh.diff(ctx.repoOwner, ctx.repoName, ctx.pullNumber),
    ]);
    await updatePullStats(ctx.pullId, detail);

    const result = await analyzePullRequest({
      repoId: ctx.repoId,
      repoFullName: ctx.repoFullName,
      pull: { number: ctx.pullNumber, title: detail.title },
      diff,
      useRepositoryContext: ctx.repoStatus === 'ready',
    });
    await completeRun(runId, result);
  } catch (error) {
    if (finalAttempt) await failRun(runId, error instanceof Error ? error.message : String(error));
    throw error;
  }
}
