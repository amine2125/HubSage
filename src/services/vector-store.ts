import postgres from 'postgres';
import OpenAI from 'openai';

const sql = postgres(process.env.DATABASE_URL!);
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface ChunkWithMetadata {
  fileId: string;
  content: string;
  startLine: number;
  endLine: number;
  tokenCount: number;
}

export class VectorStore {
  async embedAndStore(chunks: ChunkWithMetadata[]) {
    // 1. Get Embeddings in batch
    const embeddings = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: chunks.map(c => c.content),
    });

    // 2. Store in PostgreSQL
    const values = chunks.map((chunk, i) => ({
      file_id: chunk.fileId,
      content: chunk.content,
      start_line: chunk.startLine,
      end_line: chunk.endLine,
      token_count: chunk.tokenCount,
      embedding: JSON.stringify(embeddings.data[i].embedding),
    }));

    await sql`
      INSERT INTO chunks ${sql(values)}
    `;
  }

  async similaritySearch(query: string, repoId: string, limit: number = 5) {
    const queryEmbedding = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: query,
    });

    const results = await sql`
      SELECT 
        c.content, 
        c.start_line, 
        c.end_line, 
        f.path, 
        r.full_name,
        1 - (c.embedding <=> ${JSON.stringify(queryEmbedding.data[0].embedding)}::vector) as similarity
      FROM chunks c
      JOIN files f ON c.file_id = f.id
      JOIN repositories r ON f.repo_id = r.id
      WHERE r.id = ${repoId}
      ORDER BY similarity DESC
      LIMIT ${limit}
    `;

    return results;
  }
}
