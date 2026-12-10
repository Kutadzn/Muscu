import { Trophy } from 'lucide-react';
import { fmtAgo } from '~/lib';
import type { RecordRow } from '~/data/derive';

export function RecordsList({ records, now }: { records: RecordRow[]; now: Date }) {
  return (
    <ul className="divide-y divide-rim/35 dark:divide-rim/10">
      {records.map((r) => (
        <li key={r.exercise} className="flex items-center gap-3.5 py-3.5 first:pt-0">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-pr/15 text-pr">
            <Trophy size={16} strokeWidth={2.3} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold text-ink">{r.exercise}</p>
            <p className="mt-0.5 text-[12px] text-ink-3">{r.kind}</p>
          </div>
          <div className="text-right">
            <p className="num font-display text-[14px] font-bold text-ink">{r.value}</p>
            <p className="mt-0.5 text-[12px] text-ink-3">{fmtAgo(r.date, now)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
