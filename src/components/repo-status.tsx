import type { RepoView } from '@/lib/types';
import { cn } from '@/lib/format';

const LABEL: Record<RepoView['status'], string> = {
  queued: 'Queued',
  indexing: 'Indexing',
  ready: 'Indexed',
  failed: 'Index failed',
};

export function RepoStatusDot({ status, className }: { status: RepoView['status']; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block size-2 shrink-0 rounded-full',
        status === 'ready' && 'bg-[var(--add-ink)]',
        (status === 'indexing' || status === 'queued') && 'live-dot bg-accent',
        status === 'failed' && 'bg-critical',
        className,
      )}
    />
  );
}

export function repoStatusLabel(repo: Pick<RepoView, 'status' | 'filesIndexed' | 'filesTotal'>) {
  if (repo.status === 'indexing' && repo.filesTotal > 0) {
    return `Indexing ${Math.round((repo.filesIndexed / repo.filesTotal) * 100)} %`;
  }
  return LABEL[repo.status];
}
