'use client';

import { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function RedirectPage({ params }: { params: Promise<{ repoId: string }> }) {
  const { repoId } = use(params);
  const router = useRouter();

  useEffect(() => {
    const chatId = crypto.randomUUID();
    router.replace(`/chat/${repoId}/${chatId}`);
  }, [repoId, router]);

  return (
    <div className="min-h-screen bg-[#f0f4f2] flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
