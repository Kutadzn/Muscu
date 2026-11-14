import { Clock, Dumbbell, Layers, Trophy } from 'lucide-react'
import type { ReactNode } from 'react'
import { card } from '../../components/ui/styles'
import { countWorkingSets, sessionTonnage } from '../../domain/calc/volume'
import type { RecordBroken } from '../../domain/calc/records'
import { formatDuration, formatNumber } from '../../domain/format'
import type { ExerciseKind, Session } from '../../domain/types'

interface SessionStatsProps {
  session: Session
  kinds: ReadonlyMap<number, ExerciseKind>
  records: readonly RecordBroken[]
}

/** Les 4 chiffres clés d'une séance : durée, volume, séries, records. */
export function SessionStats({ session, kinds, records }: SessionStatsProps) {
  const duration = (session.endedAt ?? session.startedAt) - session.startedAt
  return (
    <div className="grid grid-cols-2 gap-3">
      <Tile icon={<Clock className="text-zinc-500 dark:text-zinc-400" />} value={formatDuration(duration)} label="Durée" />
      <Tile
        icon={<Dumbbell className="text-zinc-500 dark:text-zinc-400" />}
        value={`${formatNumber(sessionTonnage(session, kinds))}`}
        unit="kg"
        label="Volume total"
      />
      <Tile icon={<Layers className="text-zinc-500 dark:text-zinc-400" />} value={String(countWorkingSets(session))} label="Séries" />
      <Tile
        icon={<Trophy className="text-gold" />}
        value={String(records.length)}
        label={records.length > 1 ? 'Records battus' : 'Record battu'}
        highlight={records.length > 0}
      />
    </div>
  )
}

function Tile({
  icon,
  value,
  unit,
  label,
  highlight = false,
}: {
  icon: ReactNode
  value: string
  unit?: string
  label: string
  highlight?: boolean
}) {
  return (
    <div className={`${card} ${highlight ? 'ring-1 ring-gold/60' : ''}`}>
      {icon}
      <p className="tabular mt-2 text-3xl leading-none font-black">
        {value}
        {unit && <span className="ml-1 text-base font-bold text-zinc-400">{unit}</span>}
      </p>
      <p className="mt-1 text-xs font-semibold text-zinc-500">{label}</p>
    </div>
  )
}
