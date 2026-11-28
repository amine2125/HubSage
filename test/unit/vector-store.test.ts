import { describe, it, expect, vi } from 'vitest';
import { VectorStore } from '@/server/services/vector-store';

vi.mock('postgres', () => {
  const mockSql = vi.fn().mockResolvedValue([]);
  return {
    default: vi.fn().mockImplementation(() => {
      return mockSql;
    })
  };
});

vi.mock('openai', () => {
  return {
    default: vi.fn().mockImplementation(function() {
      return {
        embeddings: {
          create: vi.fn().mockResolvedValue({
            data: [{ embedding: [0.1, 0.2] }]
          })
        }
      };
    })
  };
});

describe('VectorStore', () => {
  const store = new VectorStore();

  it('should search for similar chunks', async () => {
    const results = await store.similaritySearch('query', 'repo-123');
    expect(results).toBeInstanceOf(Array);
  });
});
