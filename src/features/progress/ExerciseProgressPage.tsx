import { Trophy } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { MuscleChip } from '../../components/MuscleChip'
import { TrendChart, type TrendPoint } from '../../components/TrendChart'
import { PageHeader } from '../../components/ui/PageHeader'
import { card } from '../../components/ui/styles'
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
      <PageHeader title={exercise.name} subtitle={<MuscleChip group={exercise.muscleGroup} />} back backTo="/progres" />
      <div className="flex flex-col gap-4 px-4 pb-6">
        <section>
          <h2 className="mb-2 flex items-center gap-2 px-1 text-sm font-black tracking-wide text-zinc-500 uppercase">
            <Trophy size={16} className="text-gold" /> Mes records
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {RECORD_TYPES_BY_KIND[kind].map((type) => {
              const value = records[type]
              return (
                <div key={type} className="rounded-2xl bg-gradient-to-br from-amber-300 via-gold to-orange-500 p-[2px]">
                  <div className="h-full rounded-[14px] bg-white px-2 py-3 text-center dark:bg-zinc-900">
                    <p className="tabular text-lg leading-tight font-black">
                      {value === null ? '—' : formatRecordValue(type, kind, value)}
                    </p>
                    <p className="mt-1 text-[11px] leading-tight font-semibold text-zinc-500">{recordLabel(type, kind)}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {CHARTS_BY_KIND[kind].map(({ type, title }) => {
          const data = series(timeline, type)
          // Pas de courbe de lest pour quelqu'un qui n'en utilise jamais
          if (type === 'maxWeight' && kind === 'bodyweight' && data.length === 0) return null
          return <TrendChart key={type} title={title} data={data} color={color} format={(v) => formatRecordValue(type, kind, v)} />
        })}

        {/* Vue « tableau » des dernières séances : les données des courbes, en clair */}
        <section className={card}>
          <h3 className="mb-2 font-black">Dernières séances</h3>
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {recent.map((s) => (
              <li key={s.id}>
                <Link to={`/historique/${s.id}`} className="flex items-center gap-3 py-2.5">
                  <span className="w-16 shrink-0 text-sm text-zinc-500">{formatDateShort(s.startedAt)}</span>
                  <span className="tabular flex-1 font-semibold">{summarizeSets(setsOfExercise(s, exerciseId), kind)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
