import type { NextAuthOptions } from 'next-auth';
import { getServerSession } from 'next-auth';
import GitHubProvider from 'next-auth/providers/github';
import { encrypt } from './crypto';
import { env, isDemo } from './env';
import { upsertUser } from './store';

export interface SessionUser {
  id: string;
  login: string;
  name: string | null;
  image: string | null;
}

declare module 'next-auth' {
  interface Session {
    user: SessionUser;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    uid?: string;
    login?: string;
  }
}

/**
 * Stateless JWT sessions. On sign-in the GitHub token is encrypted and stored
 * in Postgres; it never enters the cookie, the client, or a queue payload.
 */
export function authOptions(): NextAuthOptions {
  const e = env();
  return {
    secret: e.NEXTAUTH_SECRET,
    session: { strategy: 'jwt', maxAge: 30 * 24 * 3600 },
    pages: { signIn: '/signin' },
    providers: [
      GitHubProvider({
        clientId: e.GITHUB_CLIENT_ID,
        clientSecret: e.GITHUB_CLIENT_SECRET,
        // `repo` is needed to index private repositories and read their pull requests.
        authorization: { params: { scope: 'read:user user:email repo' } },
      }),
    ],
    callbacks: {
      async jwt({ token, account, profile }) {
        if (account && profile) {
          const p = profile as { id: number; login: string; name?: string | null; email?: string | null; avatar_url?: string | null };
          token.uid = await upsertUser({
            githubId: p.id,
            login: p.login,
            name: p.name ?? null,
            email: p.email ?? null,
            avatarUrl: p.avatar_url ?? null,
            accessTokenEnc: account.access_token ? encrypt(account.access_token, e.NEXTAUTH_SECRET) : null,
          });
          token.login = p.login;
        }
        return token;
      },
      async session({ session, token }) {
        session.user = {
          id: token.uid ?? '',
          login: token.login ?? '',
          name: session.user?.name ?? null,
          image: session.user?.image ?? null,
        };
        return session;
      },
    },
  };
}

export const DEMO_USER: SessionUser = { id: 'demo-user', login: 'demo', name: 'Demo engineer', image: null };

export async function currentUser(): Promise<SessionUser | null> {
  if (isDemo()) return DEMO_USER;
  const session = await getServerSession(authOptions());
  return session?.user?.id ? session.user : null;
}
