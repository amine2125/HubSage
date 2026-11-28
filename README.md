# HubSage

HubSage reads a GitHub repository, reviews each pull request against the rest of the code, and prices the technical debt it adds **in hours**. You can also ask it questions about the codebase and get answers that cite the exact lines.

It merges two earlier projects:

- **HubSage v1**: RAG over a GitHub repository (pgvector + OpenAI).
- **ZeroDebt**: pull request analysis with a debt estimate in hours (Python/FastAPI).

The PR analysis now uses the repository index: before the model reviews a diff, HubSage retrieves related code from the rest of the repository. That lets it flag inconsistencies with existing patterns, duplicated logic and missed call sites, which ZeroDebt could not see from the diff alone.

![Overview](docs/screenshots/overview.png)

| Pull request analysis | Ask, with sources |
| --- | --- |
| ![Pull request](docs/screenshots/pull.png) | ![Ask](docs/screenshots/ask-dark.png) |

![Mobile](docs/screenshots/mobile.png)

## How it works

```mermaid
flowchart LR
  U[You] -->|connect repo| API[Next.js routes]
  GH[GitHub webhook\npull_request] -->|HMAC verified| API
  API -->|jobs| Q[(Redis / BullMQ)]
  Q --> W[Worker]
  W -->|zipball, diff| GHAPI[(GitHub API)]
  W -->|embeddings, review| OAI[(OpenAI)]
  W --> DB[(Postgres + pgvector)]
  U -->|ask| API -->|retrieve + stream| OAI
  API --> DB
```

1. **Index.** The worker downloads the default branch as one zipball, keeps source files (vendored, generated, binary and oversized files are skipped), splits them into line-addressed chunks and embeds them. Re-indexing only re-embeds files whose content hash changed.
2. **Analyze.** For each open pull request (on connect, on **Sync**, or on each webhook push), the worker fetches the diff, retrieves related code for every changed file, and asks the model for findings as JSON. Output is validated with zod.
3. **Price.** Each finding costs hours according to its severity. The model's own estimate is used when present, clamped to the severity band. 30 % is added for review, tests and integration. The range widens when fewer findings carry an explicit estimate. See `src/server/analysis/debt.ts`.
4. **Ask.** Questions retrieve the closest chunks (HNSW cosine search), and the answer streams with numbered citations that link to the indexed commit. In a pull request, the chat also sees that analysis.

## Quick start

### Explore the interface with sample data

No database or API key needed:

```bash
npm install
HUBSAGE_DEMO=1 npm run dev
```

### Run it for real

Requirements: Node 20.9+, Docker (or your own Postgres 16 with pgvector and Redis 7), an OpenAI key and a [GitHub OAuth app](https://github.com/settings/developers) with the callback `http://localhost:3000/api/auth/callback/github`.

```bash
cp .env.example .env        # fill in the keys
docker compose up -d        # Postgres + pgvector, Redis
npm install
npm run db:migrate
npm run dev:all             # web on :3000 + worker
```

### Automatic review of new pull requests

On GitHub, add a webhook to the repository:

- Payload URL: `https://<your-host>/api/webhooks/github`
- Content type: `application/json`
- Secret: the value of `GITHUB_WEBHOOK_SECRET`
- Events: **Pull requests**

Only repositories connected in HubSage are analyzed. Redelivered events are ignored (`X-GitHub-Delivery` is unique per run).

## Project layout

```
src/
  app/                 Next.js App Router: pages and API routes
    api/chat           streamed answers (NDJSON)
    api/repos          connect, status, sync, re-analyze
    api/webhooks/github
  components/          UI (server components by default, client where interactive)
  lib/                 shared view-model types and formatting
  server/
    analysis/          diff parsing, LLM review, debt model
    rag/               file filtering, chunking, retrieval
    github/            GitHub client and URL parsing
    jobs/              ingest and analyze job logic
    store.ts           all SQL
    data.ts            read models for pages, with access checks
    auth.ts, http.ts   sessions, route helpers
  workers/index.ts     BullMQ worker process
db/migrations/         SQL schema (npm run db:migrate)
test/unit, test/e2e    Vitest and Playwright
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev:all` | Web app and worker with reload |
| `npm run build && npm run start:all` | Production |
| `npm run db:migrate` | Apply new SQL migrations |
| `npm test` | Unit tests, plus integration tests when `TEST_DATABASE_URL` points at a migrated, disposable database |
| `npm run test:e2e` | Browser tests against the demo build |
| `npm run typecheck` | TypeScript |

## Security notes

- GitHub OAuth tokens are encrypted (AES-256-GCM) in Postgres. They are never put in cookies, client code or job payloads.
- Every repository read checks membership and answers 404 to non-members.
- Webhooks are refused while `GITHUB_WEBHOOK_SECRET` is unset. Signatures are compared in constant time.
- Repository URLs are parsed strictly (github.com only), archive paths are checked against zip-slip, and file count and size are capped.
- Retrieved code and diffs are passed to the model as fenced, untrusted data.

## Design

The interface was redesigned from scratch with guidance from five design skills: Anthropic `frontend-design`, Vercel `web-interface-guidelines`, `ui-ux-pro-max`, `taste-skill` and `dataviz`. The signature element is the **ledger**: one square per hour of debt, ordered by severity. The severity colors are a one-hue ramp, checked with the dataviz palette validator in light and dark mode, and each severity also has its own shape and label.

## Authors

Amine Touat ([@Amine2125](https://github.com/Amine2125)) and Adam Bel-Abed ([@AdamBelAbed](https://github.com/AdamBelAbed)).
