/**
 * Built-in sample data for HUBSAGE_DEMO=1. The repository is fictional.
 */
import type { AnalysisView, ConversationView, FindingView, MessageView, PullView, RepoView } from '@/lib/types';

const now = Date.parse('2026-11-28T09:30:00Z');
const ago = (h: number) => new Date(now - h * 3600_000).toISOString();

export const demoRepo: RepoView = {
  id: '6f1c2a3e-0b7d-4c55-9a51-3f2e8d1b7c10',
  owner: 'orbit-labs',
  name: 'payments-api',
  fullName: 'orbit-labs/payments-api',
  description: 'Charges, refunds and payouts for the Orbit platform.',
  url: 'https://github.com/orbit-labs/payments-api',
  defaultBranch: 'main',
  indexedSha: '9c41e07b2f',
  status: 'ready',
  filesTotal: 1284,
  filesIndexed: 1284,
  indexError: null,
  lastIndexedAt: ago(2),
};

export const demoRepos: RepoView[] = [
  demoRepo,
  {
    ...demoRepo,
    id: '1a2b3c4d-1111-4c55-9a51-3f2e8d1b7c11',
    name: 'web-checkout',
    fullName: 'orbit-labs/web-checkout',
    description: 'Hosted checkout pages and the embeddable payment form.',
    url: 'https://github.com/orbit-labs/web-checkout',
    status: 'indexing',
    filesTotal: 812,
    filesIndexed: 503,
    lastIndexedAt: null,
  },
];

const f = (x: Omit<FindingView, 'id'>, id: string): FindingView => ({ id, ...x });

const pr482: FindingView[] = [
  f(
    {
      title: 'Retry worker re-sends payloads without an idempotency key',
      severity: 'critical',
      category: 'reliability',
      detail:
        'deliverWithRetry() re-posts the original body on every attempt, but the merchant endpoint has no way to tell a retry from a new event. Elsewhere, chargeWebhook() in src/webhooks/charges.ts already sets an Idempotency-Key header; this path skips it, so a timeout followed by a retry can double-apply a refund.',
      suggestion:
        'Derive the key from the delivery id once, persist it with the job, and send it on every attempt. Add a test that simulates a timeout then a 200.',
      hours: 6,
      citations: [
        { path: 'src/webhooks/retry-queue.ts', startLine: 41, endLine: 68 },
        { path: 'src/webhooks/charges.ts', startLine: 112, endLine: 120 },
      ],
    },
    'F1',
  ),
  f(
    {
      title: 'Backoff is computed with Math.random() and no cap',
      severity: 'medium',
      category: 'reliability',
      detail:
        'The delay grows as 2^attempt × random() with no ceiling. After 12 attempts a delivery can wait more than an hour, longer than the 30 minute SLA documented in docs/webhooks.md.',
      suggestion: 'Use the shared backoff() helper from src/lib/retry.ts, which caps at 5 minutes and applies full jitter.',
      hours: 1.5,
      citations: [{ path: 'src/webhooks/retry-queue.ts', startLine: 22, endLine: 30 }],
    },
    'F2',
  ),
  f(
    {
      title: 'Dead-letter table has no index on merchant_id',
      severity: 'medium',
      category: 'performance',
      detail:
        'The dashboard query in src/admin/deliveries.ts filters failed_deliveries by merchant_id. Without an index this becomes a sequential scan once the table grows.',
      suggestion: 'Add a btree index on (merchant_id, created_at DESC) in the migration.',
      hours: 1,
      citations: [{ path: 'migrations/0042_failed_deliveries.sql', startLine: 1, endLine: 14 }],
    },
    'F3',
  ),
  f(
    {
      title: 'No tests for the give-up path',
      severity: 'low',
      category: 'testing',
      detail: 'The suite covers a success after one retry but not the transition to the dead-letter table after maxAttempts.',
      suggestion: 'Add a case with a fake clock that exhausts attempts and asserts the dead-letter row.',
      hours: 1,
      citations: [{ path: 'test/webhooks/retry-queue.test.ts', startLine: 1, endLine: 40 }],
    },
    'F4',
  ),
];

const run = (id: string, x: Partial<AnalysisView>): AnalysisView => ({
  id,
  status: 'completed',
  headSha: 'a1b2c3d',
  summary: null,
  findings: [],
  debtHours: null,
  debtLow: null,
  debtHigh: null,
  confidence: 'medium',
  rationale: [],
  contextFiles: [],
  model: 'gpt-4o-mini',
  error: null,
  createdAt: ago(3),
  completedAt: ago(3),
  ...x,
});

export const demoRuns: Record<number, AnalysisView> = {
  482: run('r-482', {
    headSha: 'e3f9a12',
    summary:
      'Adds a Redis-backed retry queue for webhook deliveries that fail with a 5xx or a timeout, and a dead-letter table for deliveries that exhaust their attempts. The design fits the existing queue layer, but retries are not idempotent and the backoff ignores the shared helper.',
    findings: pr482,
    debtHours: 12.25,
    debtLow: 9.25,
    debtHigh: 15.25,
    confidence: 'high',
    rationale: [
      'Findings: 1 critical (6 h), 2 medium (2.5 h), 1 low (1 h).',
      'Review, tests and integration: +2.75 h (30 %, at least 30 min).',
      '100 % of findings carry an explicit effort estimate; range ±25 %.',
    ],
    contextFiles: ['src/webhooks/charges.ts', 'src/lib/retry.ts', 'docs/webhooks.md', 'src/admin/deliveries.ts'],
    createdAt: ago(1.2),
    completedAt: ago(1.1),
  }),
  479: run('r-479', {
    summary: 'Moves invoice PDF generation to a streaming renderer to cut memory use on large invoices.',
    findings: [
      f({ title: 'Stream errors are swallowed after headers are sent', severity: 'high', category: 'reliability', detail: 'A failure mid-render leaves the client with a truncated PDF and a 200 status.', hours: 3, citations: [{ path: 'src/invoices/render.ts', startLine: 58, endLine: 74 }] }, 'F1'),
      f({ title: 'Font files read from disk on every request', severity: 'low', category: 'performance', detail: 'registerFonts() runs per request; load them once at module scope.', hours: 0.5, citations: [{ path: 'src/invoices/fonts.ts', startLine: 4, endLine: 15 }] }, 'F2'),
    ],
    debtHours: 4.5,
    debtLow: 2.75,
    debtHigh: 6.25,
    createdAt: ago(5),
    completedAt: ago(5),
  }),
  477: run('r-477', {
    summary: 'Caches currency exchange rates in Redis for an hour.',
    findings: [
      f({ title: 'Cache key ignores the rate provider', severity: 'high', category: 'design', detail: 'Two providers share one key, so a fallback provider can overwrite the primary rate.', hours: 2, citations: [{ path: 'src/fx/cache.ts', startLine: 12, endLine: 19 }] }, 'F1'),
      f({ title: 'Stale rates served with no age check at charge time', severity: 'high', category: 'reliability', detail: 'chargeInCurrency() never checks fetchedAt, so an outage can price charges with day-old rates.', hours: 2.5, citations: [{ path: 'src/charges/convert.ts', startLine: 30, endLine: 51 }] }, 'F2'),
    ],
    debtHours: 6.25,
    debtLow: 3.75,
    debtHigh: 8.75,
    createdAt: ago(20),
    completedAt: ago(20),
  }),
  476: run('r-476', {
    summary: 'Upgrades ESLint and fixes the new lint errors.',
    findings: [f({ title: 'Rule disabled file-wide instead of fixed', severity: 'low', category: 'maintainability', detail: 'no-floating-promises is turned off for all of src/payouts/.', hours: 0.5, citations: [{ path: 'src/payouts/.eslintrc.json', startLine: 1, endLine: 6 }] }, 'F1')],
    debtHours: 1,
    debtLow: 0.5,
    debtHigh: 1.5,
    confidence: 'low',
    createdAt: ago(30),
    completedAt: ago(30),
  }),
  474: run('r-474', {
    summary: 'Splits the refunds service into a module per refund type.',
    findings: [
      f({ title: 'Circular import between refunds/partial and refunds/core', severity: 'high', category: 'design', detail: 'partial.ts imports core.ts which re-exports partial.ts, so load order now matters.', hours: 3, citations: [{ path: 'src/refunds/partial.ts', startLine: 1, endLine: 8 }] }, 'F1'),
      f({ title: 'Ledger write duplicated in three modules', severity: 'medium', category: 'maintainability', detail: 'The same ledger insert appears in full.ts, partial.ts and dispute.ts with small differences.', hours: 2, citations: [{ path: 'src/refunds/full.ts', startLine: 40, endLine: 62 }] }, 'F2'),
      f({ title: 'Public refund() signature changed without a deprecation', severity: 'medium', category: 'design', detail: 'Callers in src/admin pass a positional reason argument that is now ignored.', hours: 1.5, citations: [{ path: 'src/refunds/index.ts', startLine: 10, endLine: 22 }] }, 'F3'),
      f({ title: 'Removed tests for currency rounding', severity: 'medium', category: 'testing', detail: 'rounding.test.ts was deleted with the old module and not ported.', hours: 2, citations: [] }, 'F4'),
    ],
    debtHours: 11,
    debtLow: 6.5,
    debtHigh: 15.5,
    createdAt: ago(46),
    completedAt: ago(46),
  }),
};

const pull = (n: number, title: string, author: string, adds: number, dels: number, files: number, openedH: number, latest: PullView['latest']): PullView => ({
  id: `pr-${n}`,
  number: n,
  title,
  authorLogin: author,
  url: `https://github.com/orbit-labs/payments-api/pull/${n}`,
  headSha: 'e3f9a12',
  state: 'open',
  additions: adds,
  deletions: dels,
  changedFiles: files,
  openedAt: ago(openedH),
  latest,
});

const latestOf = (r: AnalysisView): PullView['latest'] => ({
  id: r.id,
  status: r.status,
  debtHours: r.debtHours,
  debtLow: r.debtLow,
  debtHigh: r.debtHigh,
  findings: r.findings,
  completedAt: r.completedAt,
});

export const demoPulls: PullView[] = [
  pull(483, 'Add idempotency keys to POST /charges', 'mara-k', 214, 37, 9, 0.4, {
    id: 'r-483', status: 'running', debtHours: null, debtLow: null, debtHigh: null, findings: [], completedAt: null,
  }),
  pull(482, 'Retry failed webhook deliveries with a dead-letter table', 'sami.r', 486, 52, 11, 26, latestOf(demoRuns[482])),
  pull(479, 'Stream invoice PDFs instead of buffering', 'ines-d', 173, 140, 6, 50, latestOf(demoRuns[479])),
  pull(477, 'Cache exchange rates in Redis', 'tomlee', 98, 12, 4, 70, latestOf(demoRuns[477])),
  pull(476, 'Upgrade ESLint to v10', 'renovate-bot', 61, 58, 23, 80, latestOf(demoRuns[476])),
  pull(474, 'Split refunds service into modules', 'ines-d', 902, 760, 18, 120, latestOf(demoRuns[474])),
];

export const demoConversations: ConversationView[] = [
  { id: 'c-1', title: 'How webhook retries are scheduled', pullNumber: null, updatedAt: ago(1) },
  { id: 'c-2', title: 'Idempotency in the refund path', pullNumber: 482, updatedAt: ago(4) },
  { id: 'c-3', title: 'Where exchange rates are cached', pullNumber: null, updatedAt: ago(28) },
];

export const demoMessages: MessageView[] = [
  { id: 'm-1', role: 'user', content: 'How are failed webhook deliveries retried today?', sources: [] },
  {
    id: 'm-2',
    role: 'assistant',
    content: `Failed deliveries go through the shared queue layer, not a dedicated retrier.

- **Enqueue.** \`dispatchWebhook()\` posts once and, on a 5xx or timeout, pushes the event to the \`webhooks\` BullMQ queue with \`attempts: 8\` [1].
- **Backoff.** The queue uses \`backoff()\` from the retry helper: full jitter, capped at 5 minutes [2].
- **Idempotency.** Every attempt sends the same \`Idempotency-Key\`, derived from the delivery id, so merchants can drop duplicates [3].

\`\`\`ts
await queue.add('deliver', event, {
  attempts: 8,
  backoff: { type: 'custom' },
  jobId: event.deliveryId,
});
\`\`\`

Pull request #482 replaces this with its own retry loop, which loses the idempotency key on retries.`,
    sources: [
      { id: 1, path: 'src/webhooks/dispatch.ts', startLine: 18, endLine: 47, url: 'https://github.com/orbit-labs/payments-api/blob/9c41e07b2f/src/webhooks/dispatch.ts#L18-L47' },
      { id: 2, path: 'src/lib/retry.ts', startLine: 1, endLine: 26, url: 'https://github.com/orbit-labs/payments-api/blob/9c41e07b2f/src/lib/retry.ts#L1-L26' },
      { id: 3, path: 'src/webhooks/charges.ts', startLine: 112, endLine: 120, url: 'https://github.com/orbit-labs/payments-api/blob/9c41e07b2f/src/webhooks/charges.ts#L112-L120' },
    ],
  },
];

export const demoAnswer = `In the current code, refunds are idempotent at the API edge but not in the webhook retries.

- \`POST /refunds\` requires an \`Idempotency-Key\` header and stores it in \`idempotency_keys\` for 24 hours [1].
- The new retry worker in #482 re-sends deliveries without that key [2], which is why the analysis rates it **critical**.

The fix is small: persist the key with the job and send it on every attempt.`;
