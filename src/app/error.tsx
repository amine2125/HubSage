'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="grid min-h-[60dvh] place-items-center px-4">
      <div className="max-w-sm text-center">
        <h1 className="text-2xl font-semibold">This page failed to load</h1>
        <p className="mt-2 text-ink-2">The server did not answer as expected. Your data is safe.</p>
        <button type="button" onClick={reset} className="btn btn-primary mt-6">
          Try again
        </button>
      </div>
    </main>
  );
}
