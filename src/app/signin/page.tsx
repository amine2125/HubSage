import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Brand } from '@/components/brand';
import { SignInButton } from '@/components/sign-in-button';
import { currentUser } from '@/server/auth';

export const metadata: Metadata = { title: 'Sign in' };

const ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: 'This GitHub account is linked to another sign-in. Use the account you signed up with.',
  AccessDenied: 'GitHub did not grant access. Try again and approve the request.',
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  const { callbackUrl, error } = await searchParams;
  // Only same-site paths: an absolute callback URL would be an open redirect.
  const target = callbackUrl?.startsWith('/') && !callbackUrl.startsWith('//') ? callbackUrl : '/';
  if (await currentUser()) redirect(target);

  return (
    <main id="main" className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-sm">
        <Brand />
        <h1 className="mt-10 text-3xl font-semibold">Sign in to HubSage</h1>
        <p className="mt-3 text-ink-2">
          HubSage uses your GitHub account to read the repositories you connect and their pull requests. It never writes to them.
        </p>
        {error && (
          <p role="alert" className="mt-5 rounded-[10px] border border-line bg-surface px-4 py-3 text-sm text-[var(--danger)]">
            {ERRORS[error] ?? 'Sign-in did not complete. Try again.'}
          </p>
        )}
        <div className="mt-8">
          <SignInButton callbackUrl={target} />
        </div>
      </div>
    </main>
  );
}
