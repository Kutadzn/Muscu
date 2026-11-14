import { Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { MuscleDot } from '../../components/MuscleChip'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { card } from '../../components/ui/styles'
import { sessionTonnage } from '../../domain/calc/volume'
import { formatDateLong, formatDuration, formatKg, formatTime } from '../../domain/format'
import type { MuscleGroup, Session } from '../../domain/types'
import { useDoneSessions, useExerciseMaps } from '../../hooks/useData'
import { useRecordsBySession } from '../../hooks/useRecordsBySession'

/** « novembre 2026 » */
function monthLabel(ts: number): string {
  return new Date(ts).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

/** Historique : séances terminées, de la plus récente à la plus ancienne, regroupées par mois. */
export function HistoryPage() {
  const sessions = useDoneSessions()
  const { byId, kinds } = useExerciseMaps()
  const records = useRecordsBySession()

  const months = useMemo(() => {
    const groups: { label: string; sessions: Session[] }[] = []
    for (const s of sessions ?? []) {
      const label = monthLabel(s.startedAt)
      const last = groups.at(-1)
      if (last?.label === label) last.sessions.push(s)
      else groups.push({ label, sessions: [s] })
    }
    return groups
  }, [sessions])

  return (
    <>
      <PageHeader title="Historique" />
      <div className="flex flex-col gap-5 px-4 pb-6">
        {sessions?.length === 0 && (
          <EmptyState emoji="🗓️" title="Aucune séance terminée">
            Tes séances apparaîtront ici.
          </EmptyState>
        )}
        {months.map((month) => (
          <section key={month.label}>
            <h2 className="mb-2 px-1 text-sm font-black tracking-wide text-zinc-500 uppercase">{month.label}</h2>
            <ul className="flex flex-col gap-3">
              {month.sessions.map((s) => {
                const groups = [...new Set(s.exerciseIds.map((id) => byId.get(id)?.muscleGroup))].filter(
                  (g): g is MuscleGroup => g !== undefined,
                )
                const recordCount = records.get(s.id)?.length ?? 0
                return (
                  <li key={s.id}>
                    <Link to={`/historique/${s.id}`} className={`${card} block transition active:scale-[0.98]`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-black first-letter:uppercase">{formatDateLong(s.startedAt)}</p>
                          <p className="truncate text-sm text-zinc-500">
                            {s.programName ?? 'Séance libre'} · {formatTime(s.startedAt)}
                          </p>
                        </div>
                        {recordCount > 0 && (
                          <span className="flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2.5 py-1 text-xs font-black text-white">
                            <Trophy size={13} /> {recordCount}
                          </span>
                        )}
                      </div>
                      <div className="mt-3 flex items-center gap-3 text-sm">
                        <span className="flex gap-1">
                          {groups.map((g) => (
                            <MuscleDot key={g} group={g} className="size-3" />
                          ))}
                        </span>
                        <span className="tabular ml-auto font-semibold text-zinc-600 dark:text-zinc-300">
                          {formatDuration((s.endedAt ?? s.startedAt) - s.startedAt)} · {formatKg(sessionTonnage(s, kinds))}
                        </span>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
