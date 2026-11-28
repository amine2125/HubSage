import 'server-only';
import { notFound, redirect } from 'next/navigation';
import type {
  AnalysisView,
  Category,
  ConversationView,
  MessageView,
  PullView,
  RepoOverview,
  RepoView,
  Severity,
} from '@/lib/types';
import { currentUser, type SessionUser } from './auth';
import { demoConversations, demoMessages, demoPulls, demoRepo, demoRepos, demoRuns } from './demo/fixtures';
import { isDemo } from './env';
import * as store from './store';

/**
 * Read models for server components. Every function checks membership,
 * and answers 404 rather than 403 so repository ids cannot be probed.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function assertAccess(user: SessionUser, repoId: string) {
  if (!UUID.test(repoId) || !(await store.isMember(user.id, repoId))) notFound();
}

export async function listRepos(user: SessionUser): Promise<RepoView[]> {
  if (isDemo()) return demoRepos;
  return store.listReposForUser(user.id);
}

export async function getRepo(user: SessionUser, repoId: string): Promise<RepoView> {
  if (isDemo()) return demoRepos.find((r) => r.id === repoId) ?? notFound();
  await assertAccess(user, repoId);
  return (await store.getRepo(repoId)) ?? notFound();
}

export function summarize(pulls: PullView[]): RepoOverview['totals'] {
  const findingsBySeverity: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  const findingsByCategory: Partial<Record<Category, number>> = {};
  let debtHours = 0;
  let analyzed = 0;
  for (const p of pulls) {
    if (p.latest?.status !== 'completed') continue;
    analyzed++;
    debtHours += p.latest.debtHours ?? 0;
    for (const f of p.latest.findings) {
      findingsBySeverity[f.severity]++;
      findingsByCategory[f.category] = (findingsByCategory[f.category] ?? 0) + f.hours;
    }
  }
  return { debtHours: Math.round(debtHours * 4) / 4, analyzed, findingsBySeverity, findingsByCategory };
}

export async function getOverview(user: SessionUser, repoId: string): Promise<RepoOverview> {
  const repo = await getRepo(user, repoId);
  const pulls = isDemo() ? (repoId === demoRepo.id ? demoPulls : []) : await store.listPulls(repoId);
  return { repo, pulls, totals: summarize(pulls) };
}

export async function getPullDetail(
  user: SessionUser,
  repoId: string,
  number: number,
): Promise<{ repo: RepoView; pull: PullView; run: AnalysisView | null; runs: AnalysisView[] }> {
  const repo = await getRepo(user, repoId);
  if (isDemo()) {
    const pull = demoPulls.find((p) => p.number === number) ?? notFound();
    const run = demoRuns[number] ?? (pull.latest ? { ...demoRuns[482], ...pull.latest, summary: null, rationale: [], contextFiles: [], findings: [] } : null);
    return { repo, pull, run: run as AnalysisView | null, runs: run ? [run as AnalysisView] : [] };
  }
  const found = (await store.getPull(repoId, number)) ?? notFound();
  return { repo, pull: found.pull, run: found.runs[0] ?? null, runs: found.runs };
}

export async function listConversations(user: SessionUser, repoId: string): Promise<ConversationView[]> {
  if (isDemo()) return demoConversations;
  await assertAccess(user, repoId);
  return store.listConversations(user.id, repoId);
}

export async function getConversation(
  user: SessionUser,
  repoId: string,
  conversationId: string,
): Promise<{ id: string; title: string; messages: MessageView[] }> {
  if (isDemo()) {
    const c = demoConversations.find((x) => x.id === conversationId) ?? notFound();
    return { id: c.id, title: c.title, messages: c.id === 'c-1' ? demoMessages : [] };
  }
  await assertAccess(user, repoId);
  if (!UUID.test(conversationId)) notFound();
  const c = await store.getConversation(user.id, conversationId);
  if (!c || c.repoId !== repoId) notFound();
  return { id: c.id, title: c.title, messages: await store.listMessages(c.id) };
}

/**
 * Signed-in user for a page, or a redirect to sign-in. Each page calls it itself:
 * layouts and pages render in parallel, so a layout check alone does not protect a page.
 */
export async function requirePageUser(callbackPath: string): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect(`/signin?callbackUrl=${encodeURIComponent(callbackPath)}`);
  return user;
}
