import { ChevronRight } from 'lucide-react';
import type { WorkoutRow } from '~/data/derive';
import { fmt, fmtShort, fmtWeekday } from '~/lib';

/**
 * Tableau des seances : chiffres alignes, une ligne = une seance. Un clic
 * ouvre son detail dans l'Historique.
 */
export function RecentWorkouts({ rows, onOpen }: { rows: WorkoutRow[]; onOpen: (id: string) => void }) {
  if (rows.length === 0) return <p className="text-[15px] text-ink-2">Aucune séance enregistrée pour l’instant.</p>;
  return (
    <table className="w-full border-collapse text-[14px]">
      <thead>
        <tr className="text-left text-[12px] font-medium text-ink-2">
          <th className="pb-3 pr-4 font-medium">Date</th>
          <th className="pb-3 pr-4 font-medium">Séance</th>
          <th className="pb-3 pr-4 text-right font-medium">Durée</th>
          <th className="pb-3 pr-4 text-right font-medium">Séries</th>
          <th className="pb-3 pr-4 text-right font-medium">Volume</th>
          <th className="w-8 pb-3">
            <span className="sr-only">Ouvrir</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr
            key={r.id}
            onClick={() => onOpen(r.id)}
            className="group cursor-pointer border-t border-rim/35 transition-colors hover:bg-glass/30 dark:border-rim/10"
          >
            <td className="py-3.5 pr-4 text-ink-2">
              <span className="capitalize">{fmtWeekday(r.date)}</span> {fmtShort(r.date)}
            </td>
            <td className="py-3.5 pr-4">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen(r.id);
                }}
                className="text-left font-semibold text-ink"
              >
                {r.name}
              </button>
              {r.prs > 0 && (
                <span className="ml-2 inline-flex h-5 items-center rounded-full bg-pr/15 px-2 text-[11px] font-bold text-pr">
                  {r.prs} PR
                </span>
              )}
            </td>
            <td className="num py-3.5 pr-4 text-right text-ink-2">{r.durationMin !== null ? `${r.durationMin} min` : '—'}</td>
            <td className="num py-3.5 pr-4 text-right text-ink-2">{r.sets}</td>
            <td className="num py-3.5 pr-4 text-right font-semibold text-ink">{fmt(r.volumeKg)} kg</td>
            <td className="py-3.5 text-ink-3 transition-colors group-hover:text-ink">
              <ChevronRight size={16} strokeWidth={2.2} aria-hidden />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
