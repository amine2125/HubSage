import NextAuth, { NextAuthOptions } from 'next-auth';
import GitHubProvider from 'next-auth/providers/github';
import PostgresAdapter from '@auth/pg-adapter';
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL!);

export const authOptions: NextAuthOptions = {
  // @ts-ignore
  adapter: PostgresAdapter(sql),
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
      authorization: {
        params: {
          scope: 'read:user user:email repo',
        },
      },
    }),
  ],
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        // @ts-ignore
        session.user.id = user.id;
        // La session v4 avec adaptateur récupère les données de la base
        // Pour avoir l'accessToken, il faudrait le récupérer depuis la table 'accounts'
        // Pour simplifier ici, on suppose que le worker peut utiliser un token global si besoin
      }
      return session;
    },
  },
};

export default NextAuth(authOptions);
