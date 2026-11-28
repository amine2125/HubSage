export interface Chunk {
  content: string;
  startLine: number;
  endLine: number;
  tokenCount: number;
}

export class CodeChunker {
  private maxChunkSize: number = 800; // tokens approx
  private overlap: number = 100;

  async chunkFile(path: string, content: string): Promise<Chunk[]> {
    const lines = content.split('\n');
    const chunks: Chunk[] = [];
    
    // Basic implementation: split by logical blocks or line count if blocks are too large
    // For a production system, we'd use Treesitter here.
    let currentChunkLines: string[] = [];
    let startLine = 1;

    for (let i = 0; i < lines.length; i++) {
      currentChunkLines.push(lines[i]);
      
      const currentTokenCount = this.estimateTokenCount(currentChunkLines.join('\n'));
      
      if (currentTokenCount >= this.maxChunkSize) {
        chunks.push({
          content: currentChunkLines.join('\n'),
          startLine,
          endLine: i + 1,
          tokenCount: currentTokenCount,
        });

        // Start next chunk with overlap
        const overlapCount = Math.min(currentChunkLines.length, 5); // 5 lines overlap approx
        currentChunkLines = currentChunkLines.slice(-overlapCount);
        startLine = i + 1 - overlapCount + 1;
      }
    }

    // Add remaining lines
    if (currentChunkLines.length > 0) {
      chunks.push({
        content: currentChunkLines.join('\n'),
        startLine,
        endLine: lines.length,
        tokenCount: this.estimateTokenCount(currentChunkLines.join('\n')),
      });
    }

    return chunks;
  }

  // Simple token estimator (4 chars per token average)
  private estimateTokenCount(text: string): number {
    return Math.ceil(text.length / 4);
  }
}
