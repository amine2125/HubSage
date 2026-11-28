'use client';

import { LogOut } from 'lucide-react';
import { signOut } from 'next-auth/react';
import type { SessionUser } from '@/server/auth';

function Avatar({ user, size = 32 }: { user: SessionUser; size?: number }) {
  if (user.image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.image} alt="" width={size} height={size} className="rounded-full" />;
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="grid place-items-center rounded-full bg-accent-soft text-[0.8125rem] font-semibold text-accent"
    >
      {(user.name ?? user.login).slice(0, 1).toUpperCase()}
    </span>
  );
}

export function UserMenu({ user, compact = false }: { user: SessionUser; compact?: boolean }) {
  const isDemo = user.id === 'demo-user';
  if (compact) return <Avatar user={user} size={28} />;
  return (
    <div className="flex items-center gap-3 px-2">
      <Avatar user={user} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{user.name ?? user.login}</p>
        <p className="truncate text-[0.8125rem] text-ink-3">{isDemo ? 'Demo data' : `@${user.login}`}</p>
      </div>
      {!isDemo && (
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: '/' })}
          className="btn btn-sm px-2 text-ink-3 hover:bg-sunken hover:text-ink"
          aria-label="Sign out"
        >
          <LogOut className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
