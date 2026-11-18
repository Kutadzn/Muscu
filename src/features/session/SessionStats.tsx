import { countWorkingSets, sessionTonnage } from '../../domain/calc/volume'
import type { RecordBroken } from '../../domain/calc/records'
import { formatDuration, formatNumber } from '../../domain/format'
import type { ExerciseKind, Session } from '../../domain/types'

interface SessionStatsProps {
  session: Session
  kinds: ReadonlyMap<number, ExerciseKind>
  records: readonly RecordBroken[]
}

/**
 * Les chiffres clés d'une séance dans une seule surface, séparés par des filets
 * (pas quatre cartes empilées) : durée, volume, séries, records.
 */
export function SessionStats({ session, kinds, records }: SessionStatsProps) {
  const duration = (session.endedAt ?? session.startedAt) - session.startedAt
  return (
    <dl className="surface grid grid-cols-2 overflow-hidden rounded-[22px]">
      <Figure label="Durée" value={formatDuration(duration)} />
      <Figure label="Volume" value={formatNumber(sessionTonnage(session, kinds))} unit="kg" left />
      <Figure label="Séries" value={String(countWorkingSets(session))} top />
      <Figure
        label={records.length > 1 ? 'Records battus' : 'Record battu'}
        value={String(records.length)}
        accent={records.length > 0}
        top
        left
      />
    </dl>
  )
}

function Figure({
  label,
  value,
  unit,
  accent = false,
  top = false,
  left = false,
}: {
  label: string
  value: string
  unit?: string
  accent?: boolean
  top?: boolean
  left?: boolean
}) {
  return (
    <div className={`px-5 py-4 ${top ? 'border-t-[0.5px] border-separator' : ''} ${left ? 'border-l-[0.5px] border-separator' : ''}`}>
      <dt className="text-footnote text-label-2">{label}</dt>
      <dd className={`tabular mt-1 font-rounded text-title-1 leading-none ${accent ? 'text-gold' : ''}`}>
        {value}
        {unit && <span className="ml-1 text-headline text-label-2">{unit}</span>}
      </dd>
    </div>
  )
}
