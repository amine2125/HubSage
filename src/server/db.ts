import postgres from 'postgres';
import { env } from './env';

type Sql = ReturnType<typeof postgres>;

// One pool per process. The global keeps it across Next.js dev hot reloads.
const globalForDb = globalThis as unknown as { __hubsageSql?: Sql };

export function db(): Sql {
  if (!globalForDb.__hubsageSql) {
    globalForDb.__hubsageSql = postgres(env().DATABASE_URL, {
      max: Number(process.env.DATABASE_POOL_SIZE ?? 10),
      onnotice: () => {},
      transform: postgres.camel,
    });
  }
  return globalForDb.__hubsageSql;
}

/** pgvector literal for a float array. */
export function toVector(values: number[]): string {
  return `[${values.join(',')}]`;
}
