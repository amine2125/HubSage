import { verifyGitHubSignature } from '@/server/crypto';
import { env } from '@/server/env';
import { enqueueAnalysis } from '@/server/queue';
import { createRun, getRepoByFullName, upsertPull } from '@/server/store';

const ANALYZED_ACTIONS = new Set(['opened', 'synchronize', 'reopened', 'ready_for_review']);
const MAX_BODY = 5 * 1024 * 1024;

interface PullRequestEvent {
  action: string;
  repository: { full_name: string };
  pull_request: {
    number: number;
    title: string;
    html_url: string;
    draft?: boolean;
    state: string;
    created_at: string;
    additions?: number;
    deletions?: number;
    changed_files?: number;
    user?: { login: string } | null;
    head: { sha: string };
    base: { sha: string };
  };
}

/**
 * GitHub webhook (event: Pull requests). Configure the payload URL as
 * https://<host>/api/webhooks/github with content type application/json.
 */
export async function POST(req: Request) {
  const secret = env().GITHUB_WEBHOOK_SECRET;
  if (!secret) return new Response('Webhooks are disabled: GITHUB_WEBHOOK_SECRET is not set.', { status: 503 });

  const body = await req.text();
  if (body.length > MAX_BODY) return new Response('Payload too large', { status: 413 });
  if (!verifyGitHubSignature(secret, body, req.headers.get('x-hub-signature-256'))) {
    return new Response('Invalid signature', { status: 401 });
  }

  const event = req.headers.get('x-github-event');
  const deliveryId = req.headers.get('x-github-delivery') ?? undefined;
  if (event === 'ping') return new Response('pong');
  if (event !== 'pull_request') return new Response(null, { status: 204 });

  const payload = JSON.parse(body) as PullRequestEvent;
  if (!ANALYZED_ACTIONS.has(payload.action) || !payload.pull_request) return new Response(null, { status: 204 });

  // Only repositories someone connected in HubSage are analyzed.
  const repo = await getRepoByFullName(payload.repository.full_name);
  if (!repo) return new Response('Repository is not connected to HubSage', { status: 202 });

  const pr = payload.pull_request;
  const pullId = await upsertPull(repo.id, {
    number: pr.number,
    title: pr.title,
    authorLogin: pr.user?.login ?? null,
    url: pr.html_url,
    headSha: pr.head.sha,
    baseSha: pr.base.sha,
    state: pr.draft ? 'draft' : pr.state,
    openedAt: pr.created_at,
    additions: pr.additions,
    deletions: pr.deletions,
    changedFiles: pr.changed_files,
  });

  const runId = await createRun(pullId, pr.head.sha, 'webhook', deliveryId);
  if (runId) await enqueueAnalysis({ runId, userId: null });
  return new Response(null, { status: 202 });
}
