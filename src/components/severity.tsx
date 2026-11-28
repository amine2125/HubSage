import { SEVERITY_LABEL } from '@/lib/severity';
import type { Severity } from '@/lib/types';
import { cn } from '@/lib/format';

/** Each severity has its own shape and label so it never relies on colour alone; the text stays in ink. */
export function SeverityGlyph({ severity, size = 10 }: { severity: Severity; size?: number }) {
  const fill = `var(--sev-${severity})`;
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden="true" className="shrink-0">
      {severity === 'critical' && <path d="M5 0.4 9.6 5 5 9.6 0.4 5Z" fill={fill} />}
      {severity === 'high' && <path d="M5 0.8 9.6 9.2H0.4Z" fill={fill} />}
      {severity === 'medium' && <rect x="1" y="1" width="8" height="8" rx="1.6" fill={fill} />}
      {severity === 'low' && <circle cx="5" cy="5" r="3.6" fill="none" stroke={fill} strokeWidth="1.8" />}
    </svg>
  );
}

export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-ink', className)}>
      <SeverityGlyph severity={severity} />
      {SEVERITY_LABEL[severity]}
    </span>
  );
}
