import { History, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { MuscleDot } from '../../components/MuscleChip'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { List, ListRow, Section } from '../../components/ui/List'
import { SkeletonList } from '../../components/ui/Skeleton'
import { sessionTonnage } from '../../domain/calc/volume'
import { formatDuration, formatKg } from '../../domain/format'
import type { MuscleGroup, Session } from '../../domain/types'
import { useDoneSessions, useExerciseMaps } from '../../hooks/useData'
import { useRecordsBySession } from '../../hooks/useRecordsBySession'

/** « novembre 2026 » */
function monthLabel(ts: number): string {
  const label = new Date(ts).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/**
 * Une date en tuile : numéro du jour en grand, jour de la semaine en dessous.
 * Repère visuel plus rapide à parcourir qu'une date écrite en toutes lettres.
 */
function DateTile({ ts }: { ts: number }) {
  const d = new Date(ts)
  return (
    <span className="fill grid size-11 shrink-0 place-content-center rounded-[12px] text-center leading-none" aria-hidden>
      <span className="tabular font-rounded text-headline">{d.getDate()}</span>
      <span className="mt-0.5 text-[10px] font-semibold text-label-2 uppercase">{d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</span>
    </span>
  )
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
      <div className="flex flex-col gap-8 px-4">
        {sessions === undefined && <SkeletonList rows={4} />}
        {sessions?.length === 0 && (
          <EmptyState icon={History} title="Aucune séance terminée">
            Tes séances apparaîtront ici dès que tu en termineras une.
          </EmptyState>
        )}
        {months.map((month) => (
          <Section key={month.label} title={month.label} aside={`${month.sessions.length}`}>
            <List inset={72}>
              {month.sessions.map((s) => {
                const groups = [...new Set(s.exerciseIds.map((id) => byId.get(id)?.muscleGroup))].filter(
                  (g): g is MuscleGroup => g !== undefined,
                )
                const recordCount = records.get(s.id)?.length ?? 0
                return (
                  <ListRow
                    key={s.id}
                    to={`/historique/${s.id}`}
                    leading={<DateTile ts={s.startedAt} />}
                    title={<span className="font-semibold">{s.programName ?? 'Séance libre'}</span>}
                    subtitle={
                      <span className="tabular inline-flex items-center gap-2">
                        <span className="flex gap-0.5" aria-hidden>
                          {groups.map((g) => (
                            <MuscleDot key={g} group={g} className="size-2" />
                          ))}
                        </span>
                        {formatDuration((s.endedAt ?? s.startedAt) - s.startedAt)} · {formatKg(sessionTonnage(s, kinds))}
                      </span>
                    }
                    trailing={
                      recordCount > 0 && (
                        <span className="tabular inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-footnote font-semibold text-gold">
                          <Trophy size={13} strokeWidth={2.4} aria-hidden /> {recordCount}
                          <span className="sr-only">{recordCount > 1 ? 'records' : 'record'}</span>
                        </span>
                      )
                    }
                  />
                )
              })}
            </List>
          </Section>
        ))}
      </div>
    </>
  )
}
