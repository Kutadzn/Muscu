import { Trophy } from 'lucide-react'
import type { RecordBroken } from '../../domain/calc/records'
import { formatRecordValue, recordLabel } from '../../domain/recordLabels'
import type { Exercise } from '../../domain/types'

/** Liste des records battus pendant une séance, avec l'ancienne et la nouvelle valeur. */
export function RecordList({ records, byId }: { records: readonly RecordBroken[]; byId: ReadonlyMap<number, Exercise> }) {
  if (records.length === 0) return null
  return (
    <section className="rounded-3xl bg-gradient-to-br from-amber-300 via-gold to-orange-500 p-[3px]">
      <div className="rounded-[21px] bg-white p-4 dark:bg-zinc-900">
        <h2 className="mb-2 flex items-center gap-2 text-lg font-black">
          <Trophy className="text-gold" /> Records battus
        </h2>
        <ul className="flex flex-col gap-2">
          {records.map((r) => {
            const ex = byId.get(r.exerciseId)
            const kind = ex?.kind ?? 'weighted'
            return (
              <li key={`${r.exerciseId}-${r.type}`} className="flex items-baseline justify-between gap-2">
                <span className="min-w-0">
                  <span className="font-bold">{ex?.name ?? 'Exercice'}</span>
                  <span className="block text-xs text-zinc-500">{recordLabel(r.type, kind)}</span>
                </span>
                <span className="tabular shrink-0 text-right">
                  <span className="text-sm text-zinc-400 line-through">{formatRecordValue(r.type, kind, r.previous)}</span>{' '}
                  <span className="font-black text-amber-500">{formatRecordValue(r.type, kind, r.value)}</span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
