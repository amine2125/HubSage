/**
 * All SQL lives here. Functions take plain values and return view models;
 * authorization is the caller's job (see `access.ts`).
 */
import type {
  AnalysisView,
  ConversationView,
  FindingView,
  MessageView,
  PullView,
  RepoView,
  SourceView,
} from '@/lib/types';
import type { AnalysisResult } from './analysis/types';
import { db } from './db';
import type { RepoMetadata, PullDetail, PullSummary } from './github/client';

const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

/* ───────────────────────────── users ───────────────────────────── */

export async function upsertUser(u: {
  githubId: number;
  login: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  accessTokenEnc: string | null;
}): Promise<string> {
  const [row] = await db()<{ id: string }[]>`
    INSERT INTO users (github_id, login, name, email, avatar_url, access_token_enc)
    VALUES (${u.githubId}, ${u.login}, ${u.name}, ${u.email}, ${u.avatarUrl}, ${u.accessTokenEnc})
    ON CONFLICT (github_id) DO UPDATE SET
      login = EXCLUDED.login, name = EXCLUDED.name, email = EXCLUDED.email, avatar_url = EXCLUDED.avatar_url,
      access_token_enc = COALESCE(EXCLUDED.access_token_enc, users.access_token_enc), updated_at = now()
    RETURNING id
  `;
  return row.id;
}

export async function userTokenEnc(userId: string): Promise<string | null> {
  const [row] = await db()<{ accessTokenEnc: string | null }[]>`SELECT access_token_enc FROM users WHERE id = ${userId}`;
  return row?.accessTokenEnc ?? null;
}

/* ───────────────────────────── repositories ───────────────────────────── */

type RepoRow = Omit<RepoView, 'lastIndexedAt'> & { lastIndexedAt: Date | null };
const toRepo = (r: RepoRow): RepoView => ({ ...r, lastIndexedAt: iso(r.lastIndexedAt) });

export async function upsertRepo(meta: RepoMetadata): Promise<RepoView> {
  const [row] = await db()<RepoRow[]>`
    INSERT INTO repositories (github_id, owner, name, full_name, description, url, default_branch)
    VALUES (${meta.githubId}, ${meta.owner}, ${meta.name}, ${meta.fullName}, ${meta.description}, ${meta.url}, ${meta.defaultBranch})
    ON CONFLICT (github_id) DO UPDATE SET
      owner = EXCLUDED.owner, name = EXCLUDED.name, full_name = EXCLUDED.full_name,
      description = EXCLUDED.description, url = EXCLUDED.url, default_branch = EXCLUDED.default_branch,
      updated_at = now()
    RETURNING id, owner, name, full_name, description, url, default_branch, indexed_sha, status,
              files_total, files_indexed, index_error, last_indexed_at
  `;
  return toRepo(row);
}

export async function getRepo(repoId: string): Promise<RepoView | null> {
  const [row] = await db()<RepoRow[]>`
    SELECT id, owner, name, full_name, description, url, default_branch, indexed_sha, status,
           files_total, files_indexed, index_error, last_indexed_at
    FROM repositories WHERE id = ${repoId}
  `;
  return row ? toRepo(row) : null;
}

export async function getRepoByFullName(fullName: string): Promise<RepoView | null> {
  const [row] = await db()<RepoRow[]>`
    SELECT id, owner, name, full_name, description, url, default_branch, indexed_sha, status,
           files_total, files_indexed, index_error, last_indexed_at
    FROM repositories WHERE lower(full_name) = lower(${fullName})
  `;
  return row ? toRepo(row) : null;
}

export async function listReposForUser(userId: string): Promise<RepoView[]> {
  const rows = await db()<RepoRow[]>`
    SELECT r.id, r.owner, r.name, r.full_name, r.description, r.url, r.default_branch, r.indexed_sha, r.status,
           r.files_total, r.files_indexed, r.index_error, r.last_indexed_at
    FROM repositories r JOIN repository_members m ON m.repo_id = r.id
    WHERE m.user_id = ${userId}
    ORDER BY r.updated_at DESC
  `;
  return rows.map(toRepo);
}

export async function addMember(userId: string, repoId: string) {
  await db()`INSERT INTO repository_members (user_id, repo_id) VALUES (${userId}, ${repoId}) ON CONFLICT DO NOTHING`;
}

export async function isMember(userId: string, repoId: string): Promise<boolean> {
  const [row] = await db()`SELECT 1 FROM repository_members WHERE user_id = ${userId} AND repo_id = ${repoId}`;
  return Boolean(row);
}

/** Any member's id, used to pick a token for webhook-triggered work. */
export async function anyMember(repoId: string): Promise<string | null> {
  const [row] = await db()<{ userId: string }[]>`
    SELECT user_id FROM repository_members WHERE repo_id = ${repoId} ORDER BY created_at LIMIT 1
  `;
  return row?.userId ?? null;
}

export async function setRepoStatus(
  repoId: string,
  patch: Partial<Pick<RepoView, 'status' | 'filesTotal' | 'filesIndexed' | 'indexError' | 'indexedSha'>>,
) {
  const sql = db();
  const fields = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
  if (Object.keys(fields).length === 0) return;
  await sql`
    UPDATE repositories SET ${sql(fields)},
      last_indexed_at = ${patch.status === 'ready' ? sql`now()` : sql`last_indexed_at`},
      updated_at = now()
    WHERE id = ${repoId}
  `;
}

/* ───────────────────────────── pull requests & runs ───────────────────────────── */

export async function upsertPull(repoId: string, pr: PullSummary & Partial<Pick<PullDetail, 'additions' | 'deletions' | 'changedFiles'>>) {
  const [row] = await db()<{ id: string }[]>`
    INSERT INTO pull_requests (repo_id, number, title, author_login, url, head_sha, base_sha, state,
                               additions, deletions, changed_files, opened_at)
    VALUES (${repoId}, ${pr.number}, ${pr.title}, ${pr.authorLogin}, ${pr.url}, ${pr.headSha}, ${pr.baseSha},
            ${pr.state}, ${pr.additions ?? 0}, ${pr.deletions ?? 0}, ${pr.changedFiles ?? 0}, ${pr.openedAt})
    ON CONFLICT (repo_id, number) DO UPDATE SET
      title = EXCLUDED.title, author_login = EXCLUDED.author_login, url = EXCLUDED.url,
      head_sha = EXCLUDED.head_sha, base_sha = EXCLUDED.base_sha, state = EXCLUDED.state,
      additions = CASE WHEN EXCLUDED.additions > 0 THEN EXCLUDED.additions ELSE pull_requests.additions END,
      deletions = CASE WHEN EXCLUDED.deletions > 0 THEN EXCLUDED.deletions ELSE pull_requests.deletions END,
      changed_files = CASE WHEN EXCLUDED.changed_files > 0 THEN EXCLUDED.changed_files ELSE pull_requests.changed_files END,
      updated_at = now()
    RETURNING id
  `;
  return row.id;
}

export async function updatePullStats(pullId: string, s: Pick<PullDetail, 'additions' | 'deletions' | 'changedFiles' | 'state' | 'title'>) {
  await db()`
    UPDATE pull_requests SET additions = ${s.additions}, deletions = ${s.deletions}, changed_files = ${s.changedFiles},
      state = ${s.state}, title = ${s.title}, updated_at = now()
    WHERE id = ${pullId}
  `;
}

/**
 * Creates a queued run unless one already exists for this head commit
 * (or this webhook delivery). Returns null when nothing new is needed.
 */
export async function createRun(
  pullId: string,
  headSha: string,
  trigger: 'webhook' | 'manual' | 'ingest',
  deliveryId?: string,
  { force = false } = {},
): Promise<string | null> {
  const sql = db();
  if (!force) {
    const [existing] = await sql`
      SELECT 1 FROM analysis_runs
      WHERE pull_request_id = ${pullId} AND head_sha = ${headSha} AND status <> 'failed'
    `;
    if (existing) return null;
  }
  const [row] = await sql<{ id: string }[]>`
    INSERT INTO analysis_runs (pull_request_id, head_sha, trigger, delivery_id)
    VALUES (${pullId}, ${headSha}, ${trigger}, ${deliveryId ?? null})
    ON CONFLICT (delivery_id) DO NOTHING
    RETURNING id
  `;
  return row?.id ?? null;
}

export interface RunContext {
  runId: string;
  status: string;
  headSha: string;
  pullId: string;
  pullNumber: number;
  pullTitle: string;
  repoId: string;
  repoOwner: string;
  repoName: string;
  repoFullName: string;
  repoStatus: string;
}

export async function getRunContext(runId: string): Promise<RunContext | null> {
  const [row] = await db()<RunContext[]>`
    SELECT ar.id AS run_id, ar.status, ar.head_sha, pr.id AS pull_id, pr.number AS pull_number, pr.title AS pull_title,
           r.id AS repo_id, r.owner AS repo_owner, r.name AS repo_name, r.full_name AS repo_full_name, r.status AS repo_status
    FROM analysis_runs ar
    JOIN pull_requests pr ON pr.id = ar.pull_request_id
    JOIN repositories r ON r.id = pr.repo_id
    WHERE ar.id = ${runId}
  `;
  return row ?? null;
}

export async function markRunRunning(runId: string) {
  await db()`UPDATE analysis_runs SET status = 'running', started_at = now(), error = NULL WHERE id = ${runId}`;
}

export async function completeRun(runId: string, r: AnalysisResult) {
  const sql = db();
  await sql`
    UPDATE analysis_runs SET
      status = 'completed', summary = ${r.summary}, findings = ${sql.json(r.findings as never)},
      debt_hours = ${r.debt.hours}, debt_low = ${r.debt.low}, debt_high = ${r.debt.high},
      confidence = ${r.debt.confidence}, rationale = ${sql.json(r.debt.rationale)},
      context_files = ${sql.json(r.contextFiles)}, model = ${r.model}, prompt_version = ${r.promptVersion},
      completed_at = now()
    WHERE id = ${runId}
  `;
}

export async function failRun(runId: string, error: string) {
  await db()`UPDATE analysis_runs SET status = 'failed', error = ${error.slice(0, 1000)}, completed_at = now() WHERE id = ${runId}`;
}

type RunRow = {
  id: string;
  status: AnalysisView['status'];
  headSha: string;
  summary: string | null;
  findings: FindingView[];
  debtHours: string | null;
  debtLow: string | null;
  debtHigh: string | null;
  confidence: AnalysisView['confidence'];
  rationale: string[];
  contextFiles: string[];
  model: string | null;
  error: string | null;
  createdAt: Date;
  completedAt: Date | null;
};

const toRun = (r: RunRow): AnalysisView => ({
  ...r,
  debtHours: num(r.debtHours),
  debtLow: num(r.debtLow),
  debtHigh: num(r.debtHigh),
  createdAt: iso(r.createdAt)!,
  completedAt: iso(r.completedAt),
});

type PullRow = Omit<PullView, 'latest' | 'openedAt'> & { openedAt: Date | null; run: RunRow | null };

export async function listPulls(repoId: string, limit = 50): Promise<PullView[]> {
  const rows = await db()<PullRow[]>`
    SELECT pr.id, pr.number, pr.title, pr.author_login, pr.url, pr.head_sha, pr.state,
           pr.additions, pr.deletions, pr.changed_files, pr.opened_at,
           (SELECT to_jsonb(x) FROM (
              SELECT ar.id, ar.status, ar.debt_hours AS "debtHours", ar.debt_low AS "debtLow", ar.debt_high AS "debtHigh",
                     ar.findings, ar.completed_at AS "completedAt"
              FROM analysis_runs ar WHERE ar.pull_request_id = pr.id
              ORDER BY ar.created_at DESC LIMIT 1) x) AS run
    FROM pull_requests pr
    WHERE pr.repo_id = ${repoId}
    ORDER BY pr.updated_at DESC
    LIMIT ${limit}
  `;
  return rows.map(({ run, ...p }) => ({
    ...p,
    openedAt: iso(p.openedAt),
    latest: run
      ? {
          id: run.id,
          status: run.status,
          debtHours: num(run.debtHours),
          debtLow: num(run.debtLow),
          debtHigh: num(run.debtHigh),
          findings: run.findings ?? [],
          completedAt: iso(run.completedAt),
        }
      : null,
  }));
}

export async function getPull(repoId: string, number: number): Promise<{ pull: PullView; runs: AnalysisView[] } | null> {
  const sql = db();
  const [p] = await sql<(Omit<PullView, 'latest' | 'openedAt'> & { openedAt: Date | null })[]>`
    SELECT id, number, title, author_login, url, head_sha, state, additions, deletions, changed_files, opened_at
    FROM pull_requests WHERE repo_id = ${repoId} AND number = ${number}
  `;
  if (!p) return null;
  const runs = (
    await sql<RunRow[]>`
      SELECT id, status, head_sha, summary, findings, debt_hours, debt_low, debt_high, confidence, rationale,
             context_files, model, error, created_at, completed_at
      FROM analysis_runs WHERE pull_request_id = ${p.id}
      ORDER BY created_at DESC LIMIT 10
    `
  ).map(toRun);
  const latest = runs[0];
  return {
    pull: {
      ...p,
      openedAt: iso(p.openedAt),
      latest: latest
        ? { id: latest.id, status: latest.status, debtHours: latest.debtHours, debtLow: latest.debtLow, debtHigh: latest.debtHigh, findings: latest.findings, completedAt: latest.completedAt }
        : null,
    },
    runs,
  };
}

/* ───────────────────────────── conversations ───────────────────────────── */

export async function listConversations(userId: string, repoId: string): Promise<ConversationView[]> {
  const rows = await db()<(Omit<ConversationView, 'updatedAt'> & { updatedAt: Date })[]>`
    SELECT c.id, c.title, pr.number AS pull_number, c.updated_at
    FROM conversations c LEFT JOIN pull_requests pr ON pr.id = c.pull_request_id
    WHERE c.user_id = ${userId} AND c.repo_id = ${repoId}
    ORDER BY c.updated_at DESC LIMIT 50
  `;
  return rows.map((r) => ({ ...r, updatedAt: iso(r.updatedAt)! }));
}

export async function getConversation(userId: string, conversationId: string) {
  const [c] = await db()<{ id: string; repoId: string; title: string; pullRequestId: string | null }[]>`
    SELECT id, repo_id, title, pull_request_id FROM conversations WHERE id = ${conversationId} AND user_id = ${userId}
  `;
  return c ?? null;
}

export async function createConversation(userId: string, repoId: string, pullRequestId: string | null): Promise<string> {
  const [row] = await db()<{ id: string }[]>`
    INSERT INTO conversations (user_id, repo_id, pull_request_id) VALUES (${userId}, ${repoId}, ${pullRequestId}) RETURNING id
  `;
  return row.id;
}

export async function renameConversation(conversationId: string, title: string) {
  await db()`UPDATE conversations SET title = ${title.slice(0, 120)} WHERE id = ${conversationId}`;
}

export async function deleteConversation(userId: string, conversationId: string) {
  await db()`DELETE FROM conversations WHERE id = ${conversationId} AND user_id = ${userId}`;
}

export async function listMessages(conversationId: string): Promise<MessageView[]> {
  const rows = await db()<{ id: string; role: MessageView['role']; content: string; citations: SourceView[] }[]>`
    SELECT id, role, content, citations FROM messages WHERE conversation_id = ${conversationId} ORDER BY created_at
  `;
  return rows.map((r) => ({ id: r.id, role: r.role, content: r.content, sources: r.citations ?? [] }));
}

export async function addMessage(conversationId: string, role: MessageView['role'], content: string, sources: SourceView[] = []) {
  const sql = db();
  const [row] = await sql<{ id: string }[]>`
    INSERT INTO messages (conversation_id, role, content, citations)
    VALUES (${conversationId}, ${role}, ${content}, ${sql.json(sources as never)})
    RETURNING id
  `;
  await sql`UPDATE conversations SET updated_at = now() WHERE id = ${conversationId}`;
  return row.id;
}

export async function getPullId(repoId: string, number: number): Promise<string | null> {
  const [row] = await db()<{ id: string }[]>`SELECT id FROM pull_requests WHERE repo_id = ${repoId} AND number = ${number}`;
  return row?.id ?? null;
}

export async function getPullNumber(pullId: string): Promise<number | null> {
  const [row] = await db()<{ number: number }[]>`SELECT number FROM pull_requests WHERE id = ${pullId}`;
  return row?.number ?? null;
}
