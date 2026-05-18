import { NextResponse } from 'next/server';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

const connection = new Redis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null,
});
const ingestionQueue = new Queue('ingestion-queue', { connection });

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const { repoUrl } = await req.json();

  if (!repoUrl) {
    return NextResponse.json({ error: 'Repo URL is required' }, { status: 400 });
  }

  // Log a warning if no workers are detected
  const workers = await ingestionQueue.getWorkers();
  if (workers.length === 0) {
    console.warn('⚠️ WARNING: No active workers detected for "ingestion-queue". Ingestion will be stuck at 0% until "npm run worker" is started.');
  }

  const job = await ingestionQueue.add('ingest-repo', { 
    repoUrl,
    accessToken: (session as any)?.accessToken
  });

  return NextResponse.json({ 
    message: 'Ingestion started', 
    jobId: job.id 
  });
}
