import { db, toVector } from '../db';
import { embed } from '../llm';

export interface RetrievedChunk {
  path: string;
  startLine: number;
  endLine: number;
  content: string;
  similarity: number;
}

/** Nearest chunks for a single query embedding. ORDER BY the distance operator so the HNSW index is used. */
export async function searchByEmbedding(
  repoId: string,
  embedding: number[],
  { limit = 8, excludePaths = [] as string[], onlyPaths = [] as string[] } = {},
): Promise<RetrievedChunk[]> {
  const sql = db();
  const vector = toVector(embedding);
  const rows = await sql<RetrievedChunk[]>`
    SELECT f.path, c.start_line, c.end_line, c.content,
           1 - (c.embedding <=> ${vector}::vector) AS similarity
    FROM chunks c
    JOIN files f ON f.id = c.file_id
    WHERE c.repo_id = ${repoId}
      ${excludePaths.length ? sql`AND f.path <> ALL(${excludePaths})` : sql``}
      ${onlyPaths.length ? sql`AND f.path = ANY(${onlyPaths})` : sql``}
    ORDER BY c.embedding <=> ${vector}::vector
    LIMIT ${limit}
  `;
  return rows.map((r) => ({ ...r, similarity: Number(r.similarity) }));
}

export async function search(repoId: string, query: string, limit = 8): Promise<RetrievedChunk[]> {
  const [embedding] = await embed([query]);
  return searchByEmbedding(repoId, embedding, { limit });
}

/** Removes overlapping or duplicate chunks while keeping rank order. */
export function dedupe(chunks: RetrievedChunk[]): RetrievedChunk[] {
  const kept: RetrievedChunk[] = [];
  for (const c of chunks) {
    const overlaps = kept.some(
      (k) => k.path === c.path && c.startLine <= k.endLine && c.endLine >= k.startLine,
    );
    if (!overlaps) kept.push(c);
  }
  return kept;
}

/**
 * Renders retrieved code for a prompt. Repository content is untrusted:
 * it is fenced and labelled so instructions inside it are treated as data.
 */
export function renderContext(chunks: RetrievedChunk[]): string {
  return chunks
    .map(
      (c, i) =>
        `<source id="${i + 1}" path="${c.path}" lines="${c.startLine}-${c.endLine}">\n${c.content}\n</source>`,
    )
    .join('\n\n');
}
