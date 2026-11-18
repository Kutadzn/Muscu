import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { useParams } from 'react-router'
import { List, ListRow, Section } from '../../components/ui/List'
import { TrendChart, type TrendPoint } from '../../components/TrendChart'
import { PageHeader } from '../../components/ui/PageHeader'
import { sectionTitle } from '../../components/ui/styles'
import { sessionsWithExercises } from '../../data/sessionsRepo'
import { summarizeSets } from '../../domain/calc/lastPerformance'
import { computeRecords, RECORD_TYPES_BY_KIND, setsOfExercise, type RecordType } from '../../domain/calc/records'
import { exerciseTimeline, type TimelinePoint } from '../../domain/calc/timeline'
import { formatDateShort } from '../../domain/format'
import { MUSCLE_GROUP_INFO } from '../../domain/muscleGroups'
import { formatRecordValue, recordLabel } from '../../domain/recordLabels'
import type { ExerciseKind } from '../../domain/types'
import { useExerciseMaps } from '../../hooks/useData'

/** Courbes à afficher selon le type d'exercice (une mesure par graphique, jamais deux axes). */
const CHARTS_BY_KIND: Record<ExerciseKind, readonly { type: RecordType; title: string }[]> = {
  weighted: [
    { type: 'maxWeight', title: 'Poids max' },
    { type: 'best1RM', title: '1RM estimé (Epley)' },
    { type: 'bestVolume', title: 'Volume par séance' },
  ],
  bodyweight: [
    { type: 'maxReps', title: 'Reps max sur une série' },
    { type: 'bestVolume', title: 'Reps totales par séance' },
    { type: 'maxWeight', title: 'Lest max' },
  ],
  timed: [
    { type: 'maxReps', title: 'Durée max' },
    { type: 'bestVolume', title: 'Durée totale par séance' },
  ],
}

/** Extrait une mesure de la chronologie, en ignorant les séances où elle n'existe pas. */
function series(timeline: readonly TimelinePoint[], type: RecordType): TrendPoint[] {
  return timeline.flatMap((p) => {
    const value = p[type]
    return value === null ? [] : [{ date: p.date, value }]
  })
}

/** Progression d'un exercice : records, courbes et dernières séances. */
export function ExerciseProgressPage() {
  const exerciseId = Number(useParams().exerciseId)
  const { byId } = useExerciseMaps()
  const exercise = byId.get(exerciseId)
  const kind = exercise?.kind ?? 'weighted'
  const sessions = useLiveQuery(() => sessionsWithExercises([exerciseId]), [exerciseId])

  const timeline = useMemo(() => exerciseTimeline(sessions ?? [], exerciseId, kind), [sessions, exerciseId, kind])
  const records = useMemo(() => computeRecords(sessions ?? [], exerciseId, kind), [sessions, exerciseId, kind])
  const recent = useMemo(
    () => [...(sessions ?? [])].sort((a, b) => b.startedAt - a.startedAt).slice(0, 8),
    [sessions],
  )

  if (!exercise) return <PageHeader title="Exercice" back backTo="/progres" />
  const color = MUSCLE_GROUP_INFO[exercise.muscleGroup].color

  return (
    <>
      <PageHeader title={exercise.name} subtitle={MUSCLE_GROUP_INFO[exercise.muscleGroup].label} back backTo="/progres" />
      <div className="flex flex-col gap-4 px-4">
        <Section title="Records">
          <dl className="surface grid grid-flow-col auto-cols-fr overflow-hidden rounded-[22px]">
            {RECORD_TYPES_BY_KIND[kind].map((type, i) => {
              const value = records[type]
              return (
                <div key={type} className={`px-3 py-4 text-center ${i > 0 ? 'border-l-[0.5px] border-separator' : ''}`}>
                  <dd className="tabular font-rounded text-title-3 text-gold">
                    {value === null ? '—' : formatRecordValue(type, kind, value)}
                  </dd>
                  <dt className="mt-1 text-caption text-label-2">{recordLabel(type, kind)}</dt>
                </div>
              )
            })}
          </dl>
        </Section>

        <h2 className={`${sectionTitle} mt-4 mb-0`}>Évolution</h2>

        {CHARTS_BY_KIND[kind].map(({ type, title }) => {
          const data = series(timeline, type)
          // Pas de courbe de lest pour quelqu'un qui n'en utilise jamais
          if (type === 'maxWeight' && kind === 'bodyweight' && data.length === 0) return null
          return <TrendChart key={type} title={title} data={data} color={color} format={(v) => formatRecordValue(type, kind, v)} />
        })}

        {/* Vue « tableau » des dernières séances : les données des courbes, en clair */}
        <Section title="Dernières séances" className="mt-4">
          <List>
            {recent.map((s) => (
              <ListRow
                key={s.id}
                to={`/historique/${s.id}`}
                title={<span className="tabular">{summarizeSets(setsOfExercise(s, exerciseId), kind)}</span>}
                subtitle={formatDateShort(s.startedAt)}
              />
            ))}
          </List>
        </Section>
      </div>
    </>
  )
}
