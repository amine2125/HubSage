import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { env } from './env';

export const QUEUES = {
  ingest: 'hubsage-ingest',
  analyze: 'hubsage-analyze',
} as const;

export interface IngestJob {
  repoId: string;
  /** User whose GitHub token is used; null means the app-level GITHUB_TOKEN. */
  userId: string | null;
}

export interface AnalyzeJob {
  runId: string;
  userId: string | null;
}

const globalForQueue = globalThis as unknown as {
  __hubsageRedis?: Redis;
  __hubsageQueues?: { ingest: Queue<IngestJob>; analyze: Queue<AnalyzeJob> };
};

export function redis(): Redis {
  if (!globalForQueue.__hubsageRedis) {
    globalForQueue.__hubsageRedis = new Redis(env().REDIS_URL, { maxRetriesPerRequest: null });
  }
  return globalForQueue.__hubsageRedis;
}

const defaultJobOptions = {
  attempts: 3,
  backoff: { type: 'exponential' as const, delay: 5_000 },
  removeOnComplete: { age: 24 * 3600, count: 1000 },
  removeOnFail: { age: 7 * 24 * 3600 },
};

export function queues() {
  if (!globalForQueue.__hubsageQueues) {
    const connection = redis();
    globalForQueue.__hubsageQueues = {
      ingest: new Queue<IngestJob>(QUEUES.ingest, { connection, defaultJobOptions }),
      analyze: new Queue<AnalyzeJob>(QUEUES.analyze, { connection, defaultJobOptions }),
    };
  }
  return globalForQueue.__hubsageQueues;
}

export async function enqueueIngest(job: IngestJob) {
  // At most one waiting or running ingestion per repository; a finished one does not block the next.
  await queues().ingest.add('ingest', job, { deduplication: { id: `ingest-${job.repoId}` } });
}

export async function enqueueAnalysis(job: AnalyzeJob) {
  await queues().analyze.add('analyze', job, { jobId: `run-${job.runId}` });
}
