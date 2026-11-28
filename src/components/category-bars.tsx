import { CATEGORY_LABEL } from '@/lib/severity';
import type { Category } from '@/lib/types';
import { formatHours } from '@/lib/format';

/** Ranked horizontal bars, one series colour, values labelled in ink. */
export function CategoryBars({ data }: { data: Partial<Record<Category, number>> }) {
  const rows = (Object.entries(data) as [Category, number][]).filter(([, h]) => h > 0).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...rows.map(([, h]) => h), 1);
  if (rows.length === 0) return <p className="text-sm text-ink-3">No findings yet.</p>;
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Hours of debt by category</caption>
      <tbody>
        {rows.map(([cat, hours]) => (
          <tr key={cat} className="group" title={`${CATEGORY_LABEL[cat]}: ${formatHours(hours)} hours`}>
            <th scope="row" className="w-[8.5rem] py-1.5 pr-3 text-left font-normal text-ink-2">
              {CATEGORY_LABEL[cat]}
            </th>
            <td className="py-1.5">
              <div className="flex items-center gap-2.5">
                <div className="h-2.5 min-w-0 flex-1">
                  <div
                    className="h-full rounded-r-[4px] bg-[var(--series)] transition-opacity group-hover:opacity-80"
                    style={{ width: `${Math.max(3, (hours / max) * 100)}%` }}
                  />
                </div>
                <span className="num w-12 shrink-0 text-right font-medium text-ink">{formatHours(hours)} h</span>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
