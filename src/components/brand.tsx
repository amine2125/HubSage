import Link from 'next/link';

/** Mark: a 2×2 ledger with one hour in the accent colour. */
export function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <rect x="2" y="2" width="9" height="9" rx="2.4" fill="var(--ink)" />
      <rect x="13" y="2" width="9" height="9" rx="2.4" fill="var(--ink)" opacity="0.28" />
      <rect x="2" y="13" width="9" height="9" rx="2.4" fill="var(--ink)" opacity="0.28" />
      <rect x="13" y="13" width="9" height="9" rx="2.4" fill="var(--accent)" />
    </svg>
  );
}

export function Brand({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 rounded-md" aria-label="HubSage home">
      <BrandMark />
      <span className="font-display text-[1.15rem] font-semibold tracking-[-0.02em]" translate="no">
        HubSage
      </span>
    </Link>
  );
}
