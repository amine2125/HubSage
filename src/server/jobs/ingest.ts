import AdmZip from 'adm-zip';
import { sha1 } from '../crypto';
import { db, toVector } from '../db';
import { GitHubClient } from '../github/client';
import { embed } from '../llm';
import { enqueueAnalysis } from '../queue';
import { chunkFile } from '../rag/chunker';
import { MAX_FILES, isIndexable, languageOf, looksBinary, normalizeZipPath } from '../rag/files';
import { createRun, getRepo, setRepoStatus, upsertPull } from '../store';
import { githubTokenFor } from '../tokens';

const MAX_ZIP_BYTES = 200 * 1024 * 1024;
const FILES_PER_BATCH = 40;
const OPEN_PULLS_ON_INGEST = 15;
/** Keeps a single embedding input well under the model's 8k-token limit. */
const MAX_EMBED_CHARS = 24_000;

interface PendingFile {
  path: string;
  content: string;
  hash: string;
  size: number;
}

/**
 * Indexes a repository's default branch. Unchanged files (same content hash)
 * keep their embeddings, deleted files are removed, and re-indexing never
 * duplicates chunks. Afterwards, open pull requests are queued for analysis.
 */
export async function ingestRepository(
  repoId: string,
  userId: string | null,
  onProgress: (percent: number) => Promise<void> | void = () => {},
) {
  const sql = db();
  const repo = await getRepo(repoId);
  if (!repo) throw new Error(`Repository ${repoId} not found`);

  const token = await githubTokenFor(userId, repoId);
  const gh = new GitHubClient(token);

  try {
    await setRepoStatus(repoId, { status: 'indexing', indexError: null, filesIndexed: 0 });
    const headSha = await gh.headSha(repo.owner, repo.name, repo.defaultBranch);
    const zip = await gh.zipball(repo.owner, repo.name, headSha);
    if (zip.length > MAX_ZIP_BYTES) throw new Error('Repository archive is larger than 200 MB.');

    const entries = new AdmZip(zip).getEntries();
    const candidates: PendingFile[] = [];
    for (const entry of entries) {
      if (entry.isDirectory) continue;
      const path = normalizeZipPath(entry.entryName);
      if (!path || !isIndexable(path, entry.header.size)) continue;
      const data = entry.getData();
      if (looksBinary(data)) continue;
      candidates.push({ path, content: data.toString('utf8'), hash: sha1(data), size: data.length });
      if (candidates.length >= MAX_FILES) break;
    }

    const existing = new Map(
      (await sql<{ path: string; contentHash: string }[]>`SELECT path, content_hash FROM files WHERE repo_id = ${repoId}`).map(
        (r) => [r.path, r.contentHash],
      ),
    );
    const keep = new Set(candidates.map((c) => c.path));
    const removed = [...existing.keys()].filter((p) => !keep.has(p));
    if (removed.length) await sql`DELETE FROM files WHERE repo_id = ${repoId} AND path = ANY(${removed})`;

    const changed = candidates.filter((c) => existing.get(c.path) !== c.hash);
    let done = candidates.length - changed.length;
    await setRepoStatus(repoId, { filesTotal: candidates.length, filesIndexed: done });

    for (let i = 0; i < changed.length; i += FILES_PER_BATCH) {
      const batch = changed.slice(i, i + FILES_PER_BATCH);
      const chunked = batch.map((f) => ({ file: f, chunks: chunkFile(f.content) }));
      const flat = chunked.flatMap(({ file, chunks }) => chunks.map((c) => ({ file, chunk: c })));
      // The path is embedded with the code so file names contribute to retrieval.
      const vectors = flat.length ? await embed(flat.map(({ file, chunk }) => `${file.path}\n${chunk.content}`.slice(0, MAX_EMBED_CHARS))) : [];

      await sql.begin(async (tx) => {
        for (const { file } of chunked) {
          const [row] = await tx<{ id: string }[]>`
            INSERT INTO files (repo_id, path, language, content_hash, size_bytes)
            VALUES (${repoId}, ${file.path}, ${languageOf(file.path)}, ${file.hash}, ${file.size})
            ON CONFLICT (repo_id, path) DO UPDATE SET
              language = EXCLUDED.language, content_hash = EXCLUDED.content_hash,
              size_bytes = EXCLUDED.size_bytes, updated_at = now()
            RETURNING id
          `;
          await tx`DELETE FROM chunks WHERE file_id = ${row.id}`;
          const rows = flat
            .map((item, idx) => ({ item, idx }))
            .filter(({ item }) => item.file === file)
            .map(({ item, idx }) => ({
              fileId: row.id,
              repoId,
              content: item.chunk.content,
              startLine: item.chunk.startLine,
              endLine: item.chunk.endLine,
              tokenCount: item.chunk.tokenCount,
              embedding: toVector(vectors[idx]),
            }));
          if (rows.length) await tx`INSERT INTO chunks ${tx(rows)}`;
        }
      });

      done += batch.length;
      await setRepoStatus(repoId, { filesIndexed: done });
      await onProgress(Math.round((done / Math.max(1, candidates.length)) * 100));
    }

    await setRepoStatus(repoId, { status: 'ready', filesIndexed: candidates.length, indexedSha: headSha });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await setRepoStatus(repoId, { status: 'failed', indexError: message.slice(0, 500) });
    throw error;
  }

  // Index is ready: review what is currently open.
  const pulls = await gh.openPulls(repo.owner, repo.name, OPEN_PULLS_ON_INGEST);
  for (const pr of pulls) {
    const pullId = await upsertPull(repoId, pr);
    const runId = await createRun(pullId, pr.headSha, 'ingest');
    if (runId) await enqueueAnalysis({ runId, userId });
  }
}
