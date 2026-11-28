// View models shared by server components, API routes and client components.

export type RepoStatus = 'queued' | 'indexing' | 'ready' | 'failed';
export type RunStatus = 'queued' | 'running' | 'completed' | 'failed';
export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type Category = 'security' | 'reliability' | 'performance' | 'maintainability' | 'design' | 'testing';

export interface RepoView {
  id: string;
  owner: string;
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  defaultBranch: string;
  indexedSha: string | null;
  status: RepoStatus;
  filesTotal: number;
  filesIndexed: number;
  indexError: string | null;
  lastIndexedAt: string | null;
}

export interface CitationView {
  path: string;
  startLine: number;
  endLine: number;
}

export interface FindingView {
  id: string;
  title: string;
  severity: Severity;
  category: Category;
  detail: string;
  suggestion?: string;
  hours: number;
  citations: CitationView[];
}

export interface AnalysisView {
  id: string;
  status: RunStatus;
  headSha: string;
  summary: string | null;
  findings: FindingView[];
  debtHours: number | null;
  debtLow: number | null;
  debtHigh: number | null;
  confidence: 'low' | 'medium' | 'high' | null;
  rationale: string[];
  contextFiles: string[];
  model: string | null;
  error: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface PullView {
  id: string;
  number: number;
  title: string;
  authorLogin: string | null;
  url: string;
  headSha: string;
  state: string;
  additions: number;
  deletions: number;
  changedFiles: number;
  openedAt: string | null;
  latest: Pick<AnalysisView, 'id' | 'status' | 'debtHours' | 'debtLow' | 'debtHigh' | 'findings' | 'completedAt'> | null;
}

export interface RepoOverview {
  repo: RepoView;
  pulls: PullView[];
  totals: {
    debtHours: number;
    analyzed: number;
    findingsBySeverity: Record<Severity, number>;
    findingsByCategory: Partial<Record<Category, number>>;
  };
}

export interface ConversationView {
  id: string;
  title: string;
  pullNumber: number | null;
  updatedAt: string;
}

export interface SourceView {
  id: number;
  path: string;
  startLine: number;
  endLine: number;
  url: string;
}

export interface MessageView {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources: SourceView[];
}

/** Events streamed by POST /api/chat as newline-delimited JSON. */
export type ChatEvent =
  | { type: 'start'; conversationId: string; sources: SourceView[] }
  | { type: 'delta'; text: string }
  | { type: 'done'; messageId: string; title?: string }
  | { type: 'error'; message: string };
