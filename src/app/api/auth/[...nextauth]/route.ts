import NextAuth from 'next-auth';
import { authOptions } from '@/server/auth';

function handle(req: Request, ctx: { params: Promise<{ nextauth: string[] }> }) {
  return NextAuth(authOptions())(req, ctx);
}

export { handle as GET, handle as POST };
