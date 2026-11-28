'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Refreshes server data while an analysis is queued or running. */
export function RunPoller({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [active, router]);
  return null;
}
