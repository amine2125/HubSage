import { NextResponse } from 'next/server';
import { z } from 'zod';
import { currentUser, type SessionUser } from './auth';
import { isDemo } from './env';
import { isMember } from './store';

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function json<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

/** Wraps a route handler: maps HttpError/ZodError to JSON responses and hides internals. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, { status: error.status });
      if (error instanceof z.ZodError) {
        return json({ error: error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
      }
      console.error(error);
      return json({ error: 'Something went wrong on our side. Try again in a moment.' }, { status: 500 });
    }
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new HttpError(401, 'Sign in with GitHub to continue.');
  return user;
}

export async function requireRepoAccess(repoId: string): Promise<SessionUser> {
  const user = await requireUser();
  if (!z.string().uuid().safeParse(repoId).success && !isDemo()) throw new HttpError(404, 'Repository not found.');
  if (!isDemo() && !(await isMember(user.id, repoId))) throw new HttpError(404, 'Repository not found.');
  return user;
}

export async function readJson<T>(req: Request, schema: z.ZodType<T>, maxBytes = 32_000): Promise<T> {
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, 'Request body is too large.');
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Request body must be JSON.');
  }
  return schema.parse(body);
}
