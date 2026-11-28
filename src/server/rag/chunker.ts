export interface Chunk {
  content: string;
  startLine: number;
  endLine: number;
  tokenCount: number;
}

export interface ChunkOptions {
  /** Target size in (estimated) tokens. */
  maxTokens?: number;
  /** Lines repeated at the start of the next chunk. */
  overlapLines?: number;
}

/** ~4 characters per token for code and English prose. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

const BOUNDARY = /^\s*$|^(export\s+)?(async\s+)?(function|class|def|fn|func|interface|type|struct|impl|enum|const\s+\w+\s*=\s*\()/;

/**
 * Splits a file into overlapping, line-addressed chunks. When a chunk is close
 * to full it prefers to break on a blank line or a declaration so chunks read
 * as whole units, which improves retrieval quality.
 */
export function chunkFile(content: string, { maxTokens = 600, overlapLines = 4 }: ChunkOptions = {}): Chunk[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  if (lines.length === 0) return [];

  const chunks: Chunk[] = [];
  const softLimit = Math.floor(maxTokens * 0.75);
  let start = 0;
  let tokens = 0;

  const flush = (endExclusive: number) => {
    const text = lines.slice(start, endExclusive).join('\n');
    if (text.trim()) {
      chunks.push({ content: text, startLine: start + 1, endLine: endExclusive, tokenCount: estimateTokens(text) });
    }
  };

  for (let i = 0; i < lines.length; i++) {
    tokens += estimateTokens(lines[i]) + 1;
    const atBoundary = i + 1 < lines.length && BOUNDARY.test(lines[i + 1]);
    if (tokens >= maxTokens || (tokens >= softLimit && atBoundary)) {
      flush(i + 1);
      const nextStart = Math.max(start + 1, i + 1 - overlapLines);
      start = nextStart;
      tokens = lines.slice(start, i + 1).reduce((sum, l) => sum + estimateTokens(l) + 1, 0);
    }
  }
  if (start < lines.length && (chunks.length === 0 || chunks[chunks.length - 1].endLine < lines.length)) {
    flush(lines.length);
  }
  return chunks;
}
