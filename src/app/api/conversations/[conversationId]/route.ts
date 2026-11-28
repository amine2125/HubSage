import { isDemo } from '@/server/env';
import { HttpError, handler, requireUser } from '@/server/http';
import { deleteConversation } from '@/server/store';

type Ctx = { params: Promise<{ conversationId: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  const { conversationId } = await params;
  const user = await requireUser();
  if (!isDemo()) {
    if (!UUID.test(conversationId)) throw new HttpError(404, 'Conversation not found.');
    await deleteConversation(user.id, conversationId);
  }
  return new Response(null, { status: 204 });
});
