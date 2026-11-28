import Link from 'next/link';
import { Plus } from 'lucide-react';
import type { ConversationView } from '@/lib/types';
import { timeAgo } from '@/lib/format';
import { NavLink } from '../nav-link';

export function ConversationList({ repoId, conversations }: { repoId: string; conversations: ConversationView[] }) {
  return (
    <div>
      <Link href={`/repos/${repoId}/ask`} className="btn btn-quiet btn-sm w-full justify-start">
        <Plus className="size-4" aria-hidden="true" />
        New conversation
      </Link>
      <h2 className="mt-6 px-2 font-sans text-[0.8125rem] font-semibold tracking-normal text-ink-3">Recent</h2>
      {conversations.length === 0 ? (
        <p className="mt-2 px-2 text-sm text-ink-3">Your questions about this repository appear here.</p>
      ) : (
        <ul className="mt-1.5 space-y-0.5">
          {conversations.map((c) => (
            <li key={c.id}>
              <NavLink
                href={`/repos/${repoId}/ask/${c.id}`}
                className="row-link block rounded-[9px] px-2 py-2"
                activeClassName="bg-sunken"
              >
                <span className="block truncate text-[0.9rem]">{c.title}</span>
                <span className="mt-0.5 block text-[0.78rem] text-ink-3">
                  {c.pullNumber ? `#${c.pullNumber}, ` : ''}
                  {timeAgo(c.updatedAt)}
                </span>
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
