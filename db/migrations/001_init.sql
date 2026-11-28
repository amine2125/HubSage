-- HubSage schema: repository RAG index + pull request debt analysis.
-- Applied by `npm run db:migrate` (idempotent: each file runs once, tracked in schema_migrations).

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    github_id        BIGINT UNIQUE NOT NULL,
    login            TEXT NOT NULL,
    name             TEXT,
    email            TEXT,
    avatar_url       TEXT,
    -- GitHub OAuth token, AES-256-GCM encrypted with a key derived from NEXTAUTH_SECRET.
    access_token_enc TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE repositories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    github_id       BIGINT UNIQUE NOT NULL,
    owner           TEXT NOT NULL,
    name            TEXT NOT NULL,
    full_name       TEXT UNIQUE NOT NULL,
    description     TEXT,
    url             TEXT NOT NULL,
    default_branch  TEXT NOT NULL DEFAULT 'main',
    indexed_sha     TEXT,
    status          TEXT NOT NULL DEFAULT 'queued'
                    CHECK (status IN ('queued', 'indexing', 'ready', 'failed')),
    files_total     INTEGER NOT NULL DEFAULT 0,
    files_indexed   INTEGER NOT NULL DEFAULT 0,
    index_error     TEXT,
    last_indexed_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Who may read a repository's index, analyses and conversations.
CREATE TABLE repository_members (
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    repo_id    UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, repo_id)
);

CREATE TABLE files (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    repo_id      UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
    path         TEXT NOT NULL,
    language     TEXT,
    content_hash TEXT NOT NULL,
    size_bytes   INTEGER NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (repo_id, path)
);

CREATE TABLE chunks (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_id     UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    repo_id     UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
    content     TEXT NOT NULL,
    start_line  INTEGER NOT NULL,
    end_line    INTEGER NOT NULL,
    token_count INTEGER NOT NULL,
    embedding   vector(1536) NOT NULL
);

CREATE INDEX chunks_embedding_hnsw ON chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX chunks_repo_id ON chunks (repo_id);
CREATE INDEX chunks_file_id ON chunks (file_id);

CREATE TABLE pull_requests (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    repo_id       UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
    number        INTEGER NOT NULL,
    title         TEXT NOT NULL,
    author_login  TEXT,
    url           TEXT NOT NULL,
    head_sha      TEXT NOT NULL,
    base_sha      TEXT NOT NULL,
    state         TEXT NOT NULL DEFAULT 'open',
    additions     INTEGER NOT NULL DEFAULT 0,
    deletions     INTEGER NOT NULL DEFAULT 0,
    changed_files INTEGER NOT NULL DEFAULT 0,
    opened_at     TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (repo_id, number)
);

CREATE TABLE analysis_runs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pull_request_id UUID NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
    head_sha        TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'queued'
                    CHECK (status IN ('queued', 'running', 'completed', 'failed')),
    trigger         TEXT NOT NULL CHECK (trigger IN ('webhook', 'manual', 'ingest')),
    -- GitHub X-GitHub-Delivery header: makes webhook redeliveries idempotent.
    delivery_id     TEXT UNIQUE,
    summary         TEXT,
    findings        JSONB NOT NULL DEFAULT '[]'::jsonb,
    debt_hours      NUMERIC(7, 2),
    debt_low        NUMERIC(7, 2),
    debt_high       NUMERIC(7, 2),
    confidence      TEXT CHECK (confidence IN ('low', 'medium', 'high')),
    rationale       JSONB NOT NULL DEFAULT '[]'::jsonb,
    context_files   JSONB NOT NULL DEFAULT '[]'::jsonb,
    model           TEXT,
    prompt_version  TEXT,
    error           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ
);

CREATE INDEX analysis_runs_pr_created ON analysis_runs (pull_request_id, created_at DESC);

CREATE TABLE conversations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    repo_id         UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pull_request_id UUID REFERENCES pull_requests(id) ON DELETE CASCADE,
    title           TEXT NOT NULL DEFAULT 'New conversation',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX conversations_user_repo ON conversations (user_id, repo_id, updated_at DESC);

CREATE TABLE messages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role            TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content         TEXT NOT NULL,
    citations       JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX messages_conversation ON messages (conversation_id, created_at);
