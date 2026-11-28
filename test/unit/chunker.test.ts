import { describe, expect, it } from 'vitest';
import { chunkFile } from '@/server/rag/chunker';

describe('chunkFile', () => {
  it('keeps a small file in one chunk with exact line numbers', () => {
    const content = Array.from({ length: 10 }, (_, i) => `line${i + 1}`).join('\n') + '\n';
    const chunks = chunkFile(content);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toMatchObject({ startLine: 1, endLine: 10 });
  });

  it('splits large files into overlapping chunks that cover every line', () => {
    const lines = Array.from({ length: 900 }, (_, i) => `const value${i} = compute(${i}); // padding text`);
    const chunks = chunkFile(lines.join('\n'), { maxTokens: 300, overlapLines: 3 });
    expect(chunks.length).toBeGreaterThan(5);
    expect(chunks[0].startLine).toBe(1);
    expect(chunks.at(-1)!.endLine).toBe(900);
    for (let i = 1; i < chunks.length; i++) {
      expect(chunks[i].startLine).toBeLessThanOrEqual(chunks[i - 1].endLine + 1);
      expect(chunks[i].startLine).toBeGreaterThan(chunks[i - 1].startLine);
    }
    for (const c of chunks) expect(c.tokenCount).toBeLessThanOrEqual(320);
  });

  it('prefers to break before a declaration', () => {
    const block = (name: string) => [`function ${name}() {`, ...Array(30).fill('  doSomethingUseful(withArguments, andMore);'), '}'];
    const content = [...block('a'), ...block('b'), ...block('c')].join('\n');
    const chunks = chunkFile(content, { maxTokens: 400, overlapLines: 0 });
    expect(chunks[1].content.startsWith('function')).toBe(true);
  });

  it('returns nothing for empty content', () => {
    expect(chunkFile('')).toEqual([]);
  });
});
