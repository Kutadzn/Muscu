import { Trophy } from 'lucide-react'
import { List, ListRow, Section } from '../../components/ui/List'
import type { RecordBroken } from '../../domain/calc/records'
import { formatRecordValue, recordLabel } from '../../domain/recordLabels'
import type { Exercise } from '../../domain/types'

/** Records battus pendant une séance : ancienne valeur barrée, nouvelle en or. */
export function RecordList({ records, byId }: { records: readonly RecordBroken[]; byId: ReadonlyMap<number, Exercise> }) {
  if (records.length === 0) return null
  return (
    <Section title="Records battus">
      <List inset={64}>
        {records.map((r) => {
          const ex = byId.get(r.exerciseId)
          const kind = ex?.kind ?? 'weighted'
          return (
            <ListRow
              key={`${r.exerciseId}-${r.type}`}
              leading={
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold/15 text-gold" aria-hidden>
                  <Trophy size={18} strokeWidth={2.2} />
                </span>
              }
              title={ex?.name ?? 'Exercice'}
              subtitle={recordLabel(r.type, kind)}
              trailing={
                <span className="tabular text-right">
                  <span className="block text-footnote text-label-3 line-through">{formatRecordValue(r.type, kind, r.previous)}</span>
                  <span className="block font-rounded text-headline text-gold">{formatRecordValue(r.type, kind, r.value)}</span>
                </span>
              }
            />
          )
        })}
      </List>
    </Section>
  )
}
