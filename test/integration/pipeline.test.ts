/**
 * End-to-end pipeline against a real Postgres + pgvector (GitHub and OpenAI are faked).
 * Runs only when TEST_DATABASE_URL points at a migrated, disposable database.
 */
import { createHmac } from 'node:crypto';
import AdmZip from 'adm-zip';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const url = process.env.TEST_DATABASE_URL;

Object.assign(process.env, {
  DATABASE_URL: url ?? 'postgresql://unused@localhost/none',
  REDIS_URL: 'redis://localhost:6379',
  OPENAI_API_KEY: 'sk-test',
  NEXTAUTH_SECRET: 'x'.repeat(40),
  GITHUB_CLIENT_ID: 'id',
  GITHUB_CLIENT_SECRET: 'secret',
  GITHUB_WEBHOOK_SECRET: 'webhook-secret-for-tests',
});

const queued: unknown[] = [];
vi.mock('@/server/queue', () => ({
  enqueueAnalysis: vi.fn(async (job: unknown) => void queued.push(job)),
  enqueueIngest: vi.fn(async () => {}),
}));

// Deterministic fake embeddings: a bag of words hashed into 1536 dimensions.
function fakeEmbedding(text: string): number[] {
  const v = new Array(1536).fill(0);
  for (const w of text.toLowerCase().match(/[a-z]+/g) ?? []) {
    let h = 0;
    for (const ch of w) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    v[h % 1536] += 1;
  }
  v[0] += 0.001;
  return v;
}

const llmReply = {
  summary: 'Adds a retry loop.',
  findings: [
    { title: 'Retries are not idempotent', severity: 'critical', category: 'reliability', detail: 'd', effortHours: 6, citations: [{ path: 'src/retry.ts', startLine: 2, endLine: 4 }] },
    { title: 'Missing test', severity: 'low', category: 'testing', detail: 'd', citations: [{ path: 'nowhere.ts', startLine: 1, endLine: 1 }] },
  ],
};

vi.mock('@/server/llm', () => ({
  embed: vi.fn(async (texts: string[]) => texts.map(fakeEmbedding)),
  openai: () => ({
    chat: { completions: { create: vi.fn(async () => ({ choices: [{ message: { content: JSON.stringify(llmReply) } }] })) } },
  }),
}));

function zipball(files: Record<string, string>): Buffer {
  const zip = new AdmZip();
  for (const [path, content] of Object.entries(files)) zip.addFile(`acme-shop-abc123/${path}`, Buffer.from(content));
  return zip.toBuffer();
}

let repoFiles: Record<string, string> = {
  'src/charges.ts': 'export function charge(amount: number) {\n  return sendWithIdempotencyKey(amount);\n}\n',
  'src/retry.ts': 'export async function retry(fn) {\n  for (;;) {\n    await fn();\n  }\n}\n',
  'node_modules/x/index.js': 'ignored',
  'logo.png': '\u0000\u0001binary',
};

const DIFF = `diff --git a/src/retry.ts b/src/retry.ts
--- a/src/retry.ts
+++ b/src/retry.ts
@@ -1,3 +1,5 @@
 export async function retry(fn) {
+  for (let i = 0; i < 5; i++) {
+    await fn();
+  }
 }
`;

vi.mock('@/server/github/client', () => ({
  GitHubClient: class {
    async repo() {
      return { githubId: 4242, owner: 'acme', name: 'shop', fullName: 'acme/shop', description: 'Shop', url: 'https://github.com/acme/shop', defaultBranch: 'main', private: false };
    }
    async headSha() {
      return 'sha-1';
    }
    async zipball() {
      return zipball(repoFiles);
    }
    async openPulls() {
      return [{ number: 7, title: 'Add retries', authorLogin: 'dev', url: 'https://github.com/acme/shop/pull/7', headSha: 'h1', baseSha: 'b1', state: 'open', openedAt: new Date().toISOString() }];
    }
    async pull() {
      return { number: 7, title: 'Add retries', authorLogin: 'dev', url: 'https://github.com/acme/shop/pull/7', headSha: 'h1', baseSha: 'b1', state: 'open', openedAt: new Date().toISOString(), additions: 3, deletions: 0, changedFiles: 1 };
    }
    async diff() {
      return DIFF;
    }
  },
}));

describe.skipIf(!url)('pipeline (Postgres)', () => {
  let store: typeof import('@/server/store');
  let db: typeof import('@/server/db');
  let userId: string;
  let repoId: string;

  beforeAll(async () => {
    store = await import('@/server/store');
    db = await import('@/server/db');
    await db.db()`TRUNCATE users, repositories CASCADE`;
    userId = await store.upsertUser({ githubId: 1, login: 'dev', name: null, email: null, avatarUrl: null, accessTokenEnc: null });
    const { GitHubClient } = await import('@/server/github/client');
    const repo = await store.upsertRepo(await new GitHubClient().repo('acme', 'shop'));
    repoId = repo.id;
    await store.addMember(userId, repoId);
  });

  afterAll(async () => {
    await db?.db().end();
  });

  it('indexes source files only and queues open pull requests', async () => {
    const { ingestRepository } = await import('@/server/jobs/ingest');
    await ingestRepository(repoId, userId);
    const repo = await store.getRepo(repoId);
    expect(repo).toMatchObject({ status: 'ready', filesTotal: 2, filesIndexed: 2, indexedSha: 'sha-1' });
    const [{ count }] = await db.db()<{ count: string }[]>`SELECT count(*) FROM chunks WHERE repo_id = ${repoId}`;
    expect(Number(count)).toBe(2);
    expect(queued).toHaveLength(1);
  });

  it('re-indexing keeps unchanged files, replaces changed ones, removes deleted ones', async () => {
    const { ingestRepository } = await import('@/server/jobs/ingest');
    repoFiles = { 'src/retry.ts': 'export async function retry(fn) {\n  return fn();\n}\n' };
    await ingestRepository(repoId, userId);
    const rows = await db.db()<{ path: string; n: string }[]>`
      SELECT f.path, count(c.id) AS n FROM files f LEFT JOIN chunks c ON c.file_id = f.id WHERE f.repo_id = ${repoId} GROUP BY f.path`;
    expect(rows.map((r) => [r.path, Number(r.n)])).toEqual([['src/retry.ts', 1]]);
  });

  it('retrieves by similarity through the HNSW index', async () => {
    const { searchByEmbedding } = await import('@/server/rag/retriever');
    const hits = await searchByEmbedding(repoId, fakeEmbedding('retry fn'), { limit: 3 });
    expect(hits[0]).toMatchObject({ path: 'src/retry.ts', startLine: 1 });
    expect(hits[0].similarity).toBeGreaterThan(0);
  });

  it('runs an analysis, prices it and drops citations outside the change', async () => {
    const { runAnalysis } = await import('@/server/jobs/analyze');
    const { runId } = queued[0] as { runId: string };
    await runAnalysis(runId, userId);
    const detail = await store.getPull(repoId, 7);
    const run = detail!.runs[0];
    expect(run.status).toBe('completed');
    expect(run.findings).toHaveLength(2);
    expect(run.findings[1].citations).toEqual([]);
    expect(run.debtHours).toBeGreaterThan(6);
    expect(detail!.pull.additions).toBe(3);
    const pulls = await store.listPulls(repoId);
    expect(pulls[0].latest).toMatchObject({ status: 'completed', debtHours: run.debtHours });
    expect(await store.createRun(detail!.pull.id, 'h1', 'manual')).toBeNull(); // same head commit
  });

  it('accepts a signed webhook once, rejects a bad signature', async () => {
    const { POST } = await import('@/app/api/webhooks/github/route');
    const body = JSON.stringify({
      action: 'synchronize',
      repository: { full_name: 'acme/shop' },
      pull_request: { number: 7, title: 'Add retries', html_url: 'u', state: 'open', created_at: new Date().toISOString(), user: { login: 'dev' }, head: { sha: 'h2' }, base: { sha: 'b1' } },
    });
    const sig = `sha256=${createHmac('sha256', 'webhook-secret-for-tests').update(body).digest('hex')}`;
    const req = (signature: string) =>
      new Request('http://x/api/webhooks/github', {
        method: 'POST',
        body,
        headers: { 'x-hub-signature-256': signature, 'x-github-event': 'pull_request', 'x-github-delivery': 'd-1' },
      });
    const before = queued.length;
    expect((await POST(req('sha256=bad'))).status).toBe(401);
    expect((await POST(req(sig))).status).toBe(202);
    expect((await POST(req(sig))).status).toBe(202); // redelivery
    expect(queued.length).toBe(before + 1);
  });

  it('stores conversations per user', async () => {
    const c = await store.createConversation(userId, repoId, null);
    await store.addMessage(c, 'user', 'hi');
    await store.addMessage(c, 'assistant', 'hello', [{ id: 1, path: 'a', startLine: 1, endLine: 2, url: 'u' }]);
    expect((await store.listMessages(c)).map((m) => m.role)).toEqual(['user', 'assistant']);
    expect(await store.listConversations(userId, repoId)).toHaveLength(1);
    const stranger = await store.upsertUser({ githubId: 2, login: 'x', name: null, email: null, avatarUrl: null, accessTokenEnc: null });
    expect(await store.getConversation(stranger, c)).toBeNull();
    expect(await store.isMember(stranger, repoId)).toBe(false);
  });
});
