import { ChevronRight, TrendingUp } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { MuscleTile } from '../../components/MuscleChip'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { computeRecords, RECORD_TYPES_BY_KIND } from '../../domain/calc/records'
import { usageByMuscleGroup, type ExerciseUsage } from '../../domain/calc/usage'
import { formatRelativeDay, plural } from '../../domain/format'
import { MUSCLE_GROUP_INFO } from '../../domain/muscleGroups'
import { formatRecordValue } from '../../domain/recordLabels'
import type { Session } from '../../domain/types'
import { useDoneSessions, useExerciseMaps } from '../../hooks/useData'

/** Onglet Progrès : exercices déjà pratiqués, regroupés par partie du corps. */
export function ProgressPage() {
  const sessions = useDoneSessions()
  const { byId } = useExerciseMaps()
  const groups = useMemo(() => usageByMuscleGroup(sessions ?? [], byId), [sessions, byId])

  return (
    <>
      <PageHeader title="Progrès" subtitle="Choisis un exercice" />
      <div className="flex flex-col gap-6 px-4 pb-6">
        {sessions !== undefined && groups.length === 0 && (
          <EmptyState icon={TrendingUp} title="Pas encore de données">
            Termine ta première séance pour voir tes courbes et tes records ici.
          </EmptyState>
        )}

        {groups.map(({ group, items }) => (
          <section key={group}>
            <h2 className="mb-2 flex items-center gap-2.5 px-1">
              <MuscleTile group={group} size={28} />
              <span className="text-lg font-bold">{MUSCLE_GROUP_INFO[group].label}</span>
              <span className="ml-auto text-sm text-zinc-500 dark:text-zinc-400">{plural(items.length, 'exercice')}</span>
            </h2>
            {/* Liste groupée façon iOS : une seule plaque de verre, des lignes séparées */}
            <ul className="glass divide-y divide-black/5 overflow-hidden rounded-3xl dark:divide-white/6">
              {items.map((usage) => (
                <li key={usage.exercise.id}>
                  <ExerciseRow usage={usage} sessions={sessions ?? []} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}

/** Une ligne : nom, fréquence, et le record principal de l'exercice à droite. */
function ExerciseRow({ usage, sessions }: { usage: ExerciseUsage; sessions: readonly Session[] }) {
  const { exercise, count, lastDate } = usage
  const mainType = RECORD_TYPES_BY_KIND[exercise.kind][0] ?? 'maxWeight'
  const best = useMemo(() => computeRecords(sessions, exercise.id, exercise.kind)[mainType], [sessions, exercise, mainType])

  return (
    <Link to={`/progres/${exercise.id}`} className="lg-press flex min-h-16 items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{exercise.name}</p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {plural(count, 'séance')} · {formatRelativeDay(lastDate)}
        </p>
      </div>
      {best !== null && (
        <span className="tabular text-right text-sm font-bold">{formatRecordValue(mainType, exercise.kind, best)}</span>
      )}
      <ChevronRight size={18} className="shrink-0 text-zinc-400" />
    </Link>
  )
}
