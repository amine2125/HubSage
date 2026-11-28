import { z } from 'zod';
import type { ChatEvent, MessageView, SourceView } from '@/lib/types';
import { answer, titleFor } from '@/server/chat';
import { demoAnswer, demoRepo } from '@/server/demo/fixtures';
import { isDemo } from '@/server/env';
import { HttpError, handler, readJson, requireRepoAccess } from '@/server/http';
import * as store from '@/server/store';

const body = z.object({
  repoId: z.string().min(1),
  conversationId: z.string().uuid().optional(),
  pullNumber: z.number().int().positive().optional(),
  message: z.string().trim().min(1, 'Write a question first.').max(4000, 'Keep questions under 4,000 characters.'),
});

const encoder = new TextEncoder();
const line = (e: ChatEvent) => encoder.encode(`${JSON.stringify(e)}\n`);

function ndjson(run: (send: (e: ChatEvent) => void) => Promise<void>, extraHeaders: Record<string, string> = {}) {
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: ChatEvent) => controller.enqueue(line(e));
      try {
        await run(send);
      } catch (error) {
        console.error(error);
        send({ type: 'error', message: 'The answer was interrupted. Send the question again.' });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', ...extraHeaders },
  });
}

function demoStream(conversationId: string) {
  const sources: SourceView[] = [
    { id: 1, path: 'src/refunds/idempotency.ts', startLine: 8, endLine: 39, url: `${demoRepo.url}/blob/9c41e07b2f/src/refunds/idempotency.ts#L8-L39` },
    { id: 2, path: 'src/webhooks/retry-queue.ts', startLine: 41, endLine: 68, url: `${demoRepo.url}/blob/9c41e07b2f/src/webhooks/retry-queue.ts#L41-L68` },
  ];
  return ndjson(async (send) => {
    send({ type: 'start', conversationId, sources });
    for (const word of demoAnswer.split(/(?<=\s)/)) {
      send({ type: 'delta', text: word });
      await new Promise((r) => setTimeout(r, 18));
    }
    send({ type: 'done', messageId: crypto.randomUUID() });
  }, { 'X-HubSage-Demo': '1' });
}

/** Streams an answer grounded in the repository index (and a pull request analysis, when scoped to one). */
export const POST = handler(async (req: Request) => {
  const input = await readJson(req, body);
  const user = await requireRepoAccess(input.repoId);
  if (isDemo()) return demoStream(input.conversationId ?? 'c-new');

  const repo = await store.getRepo(input.repoId);
  if (!repo) throw new HttpError(404, 'Repository not found.');
  if (repo.status !== 'ready' && !repo.indexedSha) throw new HttpError(409, 'This repository is still being indexed.');

  let conversationId = input.conversationId;
  let pullRequestId: string | null = null;
  let history: MessageView[] = [];
  if (conversationId) {
    const c = await store.getConversation(user.id, conversationId);
    if (!c || c.repoId !== repo.id) throw new HttpError(404, 'Conversation not found.');
    pullRequestId = c.pullRequestId;
    history = await store.listMessages(conversationId);
  } else {
    pullRequestId = input.pullNumber ? await store.getPullId(repo.id, input.pullNumber) : null;
    conversationId = await store.createConversation(user.id, repo.id, pullRequestId);
  }

  let analysis = null;
  if (pullRequestId) {
    const number = input.pullNumber ?? (await store.getPullNumber(pullRequestId));
    const detail = number ? await store.getPull(repo.id, number) : null;
    const run = detail?.runs.find((r) => r.status === 'completed');
    if (detail && run) analysis = { pullNumber: detail.pull.number, pullTitle: detail.pull.title, run };
  }

  await store.addMessage(conversationId, 'user', input.message);
  const { sources, stream } = await answer({
    repoId: repo.id,
    repoFullName: repo.fullName,
    ref: repo.indexedSha ?? repo.defaultBranch,
    history,
    question: input.message,
    analysis,
  });

  const id = conversationId;
  return ndjson(async (send) => {
    send({ type: 'start', conversationId: id, sources });
    let reply = '';
    for await (const part of stream) {
      const text = part.choices[0]?.delta?.content;
      if (text) {
        reply += text;
        send({ type: 'delta', text });
      }
    }
    const messageId = await store.addMessage(id, 'assistant', reply, sources);
    let title: string | undefined;
    if (history.length === 0) {
      title = await titleFor(input.message, reply).catch(() => undefined);
      if (title) await store.renameConversation(id, title);
    }
    send({ type: 'done', messageId, title });
  });
});
