import OpenAI from 'openai';
import { env } from './env';

const globalForLlm = globalThis as unknown as { __hubsageOpenAI?: OpenAI };

export function openai(): OpenAI {
  if (!globalForLlm.__hubsageOpenAI) {
    globalForLlm.__hubsageOpenAI = new OpenAI({ apiKey: env().OPENAI_API_KEY, maxRetries: 3 });
  }
  return globalForLlm.__hubsageOpenAI;
}

const EMBEDDING_BATCH = 96;

/** Embeds texts in batches, preserving order. */
export async function embed(texts: string[]): Promise<number[][]> {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH) {
    const batch = texts.slice(i, i + EMBEDDING_BATCH);
    const res = await openai().embeddings.create({ model: env().OPENAI_EMBEDDING_MODEL, input: batch });
    for (const item of res.data.sort((a, b) => a.index - b.index)) out.push(item.embedding);
  }
  return out;
}
