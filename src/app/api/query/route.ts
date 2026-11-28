import { OpenAIStream, StreamingTextResponse } from 'ai';
import { QueryEngine } from '@/server/services/query-engine';

const queryEngine = new QueryEngine();

export async function POST(req: Request) {
  const { messages, repoId } = await req.json();

  if (!messages || !repoId) {
    return new Response('Messages and Repo ID are required', { status: 400 });
  }

  const lastMessage = messages[messages.length - 1];
  const question = lastMessage.content;

  const stream = await queryEngine.query(question, repoId);

  // OpenAIStream converts the OpenAI completion to a readable stream
  // We cast as any to bypass the strict type mismatch with newer AI SDK versions
  const aiStream = OpenAIStream(stream as any);

  return new StreamingTextResponse(aiStream);
}
