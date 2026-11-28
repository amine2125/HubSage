import { describe, it, expect } from 'vitest';
import { CodeChunker } from '@/server/services/chunker';

describe('CodeChunker', () => {
  const chunker = new CodeChunker();

  it('should split code into chunks based on line count and token estimate', async () => {
    const content = 'line1\nline2\nline3\nline4\nline5\nline6\nline7\nline8\nline9\nline10';
    // Max chunk size is 800 tokens, so this small content should be 1 chunk
    const chunks = await chunker.chunkFile('test.ts', content);
    
    expect(chunks.length).toBe(1);
    expect(chunks[0].content).toBe(content);
    expect(chunks[0].startLine).toBe(1);
    expect(chunks[0].endLine).toBe(10);
  });

  it('should create multiple chunks if content is too large', async () => {
    // Each line is ~6 chars, we need > 3200 chars for > 800 tokens
    const longContent = Array(600).fill('const x = "very long line indeed";').join('\n');
    const chunks = await chunker.chunkFile('large.ts', longContent);
    
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].tokenCount).toBeGreaterThanOrEqual(800);
  });
});
