import Link from 'next/link';
import { Brand } from '@/components/brand';

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-4">
      <div className="max-w-sm">
        <Brand />
        <h1 className="mt-10 text-3xl font-semibold">Nothing here</h1>
        <p className="mt-3 text-ink-2">This page does not exist, or your GitHub account cannot see the repository it belongs to.</p>
        <Link href="/" className="btn btn-primary mt-8">
          Back to your repositories
        </Link>
      </div>
    </main>
  );
}
