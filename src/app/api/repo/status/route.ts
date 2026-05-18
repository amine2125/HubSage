import { NextResponse } from 'next/server';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import postgres from 'postgres';

const connection = new Redis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null,
});
const ingestionQueue = new Queue('ingestion-queue', { connection });
const sql = postgres(process.env.DATABASE_URL!);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get('jobId');

  if (!jobId) {
    return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
  }

  const job = await ingestionQueue.getJob(jobId);

  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  const state = await job.getState();
  
  if (state === 'completed') {
    return NextResponse.json({ 
      status: 'completed', 
      repoId: job.returnvalue?.repoId 
    });
  }

  return NextResponse.json({ 
    status: state,
    progress: job.progress || 0
  });
}
