# RATE_LIMITS.md - API & Queue Management

## GitHub API
- **GraphQL**: Preferred for batch metadata.
- **REST**: Used for file content retrieval.
- **Token Management**: Refresh OAuth tokens; handle 5000 requests/hour limit for authenticated users.

## OpenAI API
- **Embeddings**: Max 8192 tokens per batch.
- **Chat**: Stream tokens to avoid timeouts; handle TPM/RPM limits with exponential backoff.

## BullMQ / Redis
- **Concurrency**: Limit concurrent indexing jobs to 3 per worker instance.
- **Priority**: Prioritize user queries over background full-repo indexing.

## Application Level
- **File Size Limit**: Ignore files > 500KB for indexing.
- **Repo Size Limit**: Initial limit of 50MB per repository.
