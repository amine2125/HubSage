'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/format';

/** A link that marks itself current when the path matches. */
export function NavLink({
  href,
  exact = false,
  also = [],
  className,
  activeClassName,
  children,
}: {
  href: string;
  exact?: boolean;
  /** Extra path prefixes that also make this link current. */
  also?: string[];
  className?: string;
  activeClassName?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active =
    (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)) ||
    also.some((p) => pathname.startsWith(p));
  return (
    <Link href={href} aria-current={active ? 'page' : undefined} className={cn(className, active && activeClassName)}>
      {children}
    </Link>
  );
}
