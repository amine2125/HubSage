import 'dotenv/config';
import { Worker, type Job } from 'bullmq';
import { env } from '../server/env';
import { runAnalysis } from '../server/jobs/analyze';
import { ingestRepository } from '../server/jobs/ingest';
import { QUEUES, redis, type AnalyzeJob, type IngestJob } from '../server/queue';

env(); // fail fast on bad configuration

const connection = redis();

const ingest = new Worker<IngestJob>(
  QUEUES.ingest,
  async (job: Job<IngestJob>) => {
    await ingestRepository(job.data.repoId, job.data.userId, (p) => job.updateProgress(p));
  },
  { connection, concurrency: 2 },
);

const analyze = new Worker<AnalyzeJob>(
  QUEUES.analyze,
  async (job: Job<AnalyzeJob>) => {
    const finalAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
    await runAnalysis(job.data.runId, job.data.userId, { finalAttempt });
  },
  { connection, concurrency: 4 },
);

for (const [name, worker] of [['ingest', ingest], ['analyze', analyze]] as const) {
  worker.on('completed', (job) => console.log(`[${name}] ${job.id} completed`));
  worker.on('failed', (job, err) => console.error(`[${name}] ${job?.id} failed: ${err.message}`));
}

console.log('HubSage worker ready: ingest ×2, analyze ×4');

async function shutdown() {
  await Promise.all([ingest.close(), analyze.close()]);
  await connection.quit();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
