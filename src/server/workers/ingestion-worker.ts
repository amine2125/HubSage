import 'dotenv/config';
import { Worker } from 'bullmq';
import Redis from 'ioredis';
import postgres from 'postgres';
import AdmZip from 'adm-zip';
import { GitHubService } from '../services/github.js';
import { CodeChunker } from '../services/chunker.js';
import { VectorStore } from '../services/vector-store.js';

console.log('--- HubSage Ingestion Worker Starting ---');
console.log('Checking environment variables...');

if (!process.env.REDIS_URL) console.error('CRITICAL: REDIS_URL is missing');
if (!process.env.DATABASE_URL) console.error('CRITICAL: DATABASE_URL is missing');

const connection = new Redis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null,
});

connection.on('connect', () => console.log('✅ Connected to Redis'));
connection.on('error', (err) => console.error('❌ Redis Connection Error:', err));

const sql = postgres(process.env.DATABASE_URL!, {
  onnotice: () => {},
});
const chunker = new CodeChunker();
const vectorStore = new VectorStore();

const worker = new Worker('ingestion-queue', async (job) => {
  const { repoUrl, accessToken } = job.data;
  const token = accessToken || process.env.GITHUB_ACCESS_TOKEN;
  
  console.log(`Starting ingestion for: ${repoUrl}`);
  console.log(`Auth mode: ${token ? 'Authenticated (PAT/OAuth)' : 'Anonymous (Rate-limited)'}`);

  const cleanUrl = repoUrl.replace(/\/$/, '').replace(/\.git$/, '');
  const urlParts = cleanUrl.replace('https://github.com/', '').split('/');
  const owner = urlParts[0];
  const repo = urlParts[1];

  if (!owner || !repo) throw new Error('Invalid repo URL');

  const github = new GitHubService(token!);

  try {
    const meta = await github.getRepoMetadata(owner, repo);
    
    const [repository] = await sql`
      INSERT INTO repositories (github_id, name, full_name, description, url, default_branch)
      VALUES (${meta.id}, ${meta.name}, ${meta.fullName}, ${meta.description}, ${meta.url}, ${meta.defaultBranch})
      ON CONFLICT (github_id) DO UPDATE SET updated_at = CURRENT_TIMESTAMP
      RETURNING id
    `;

    if (!repository) throw new Error('Failed to insert repository');

    // 1. Download zipball (ONLY 1 API CALL!)
    console.log('Downloading repository archive...');
    const zipBuffer = await github.downloadRepo(owner, repo, meta.defaultBranch);
    const zip = new AdmZip(zipBuffer);
    const zipEntries = zip.getEntries();

    // 2. Filter code files
    const codeEntries = zipEntries.filter(entry => 
      !entry.isDirectory && github.isCodeFile(entry.entryName)
    );

    const totalFiles = codeEntries.length;
    let processedFiles = 0;

    console.log(`Found ${totalFiles} code files to index.`);

    for (const entry of codeEntries) {
      // Remove the root folder name from the path in the zip
      const relativePath = entry.entryName.split('/').slice(1).join('/');
      if (!relativePath) continue;

      console.log(`Processing [${processedFiles + 1}/${totalFiles}]: ${relativePath}`);
      
      const content = entry.getData().toString('utf-8');
      
      const [dbFile] = await sql`
        INSERT INTO files (repo_id, path, extension, last_commit_sha)
        VALUES (${repository.id}, ${relativePath}, ${relativePath.split('.').pop() || null}, 'zip-import')
        ON CONFLICT (repo_id, path) DO UPDATE SET last_commit_sha = 'zip-import'
        RETURNING id
      `;

      if (dbFile) {
        const chunks = await chunker.chunkFile(relativePath, content);
        await vectorStore.embedAndStore(chunks.map(c => ({
          fileId: dbFile.id,
          content: c.content,
          startLine: c.startLine,
          endLine: c.endLine,
          tokenCount: c.tokenCount
        })));
      }

      processedFiles++;
      await job.updateProgress(Math.round((processedFiles / totalFiles) * 100));
    }

    await sql`UPDATE repositories SET last_indexed_at = CURRENT_TIMESTAMP WHERE id = ${repository.id}`;
    console.log(`Successfully indexed ${processedFiles} files for ${repoUrl}`);
    
    return { repoId: repository.id };
  } catch (error) {
    console.error(`Failed to ingest ${repoUrl}:`, error);
    throw error;
  }
}, { connection });

console.log('Ingestion Worker (Optimized) started...');
