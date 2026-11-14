import { ChevronRight, TrendingUp } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { MuscleChip } from '../../components/MuscleChip'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { card } from '../../components/ui/styles'
import { formatRelativeDay, plural } from '../../domain/format'
import type { Exercise } from '../../domain/types'
import { useDoneSessions, useExerciseMaps } from '../../hooks/useData'

interface ExerciseUsage {
  exercise: Exercise
  count: number
  lastDate: number
}

/** Onglet Progrès : choix d'un exercice déjà pratiqué. */
export function ProgressPage() {
  const sessions = useDoneSessions()
  const { byId } = useExerciseMaps()

  /** Exercices pratiqués, du plus récent au plus ancien. */
  const usages = useMemo(() => {
    const map = new Map<number, ExerciseUsage>()
    for (const s of sessions ?? []) {
      for (const id of s.exerciseIds) {
        const exercise = byId.get(id)
        if (!exercise) continue
        const u = map.get(id)
        if (u) {
          u.count++
          u.lastDate = Math.max(u.lastDate, s.startedAt)
        } else {
          map.set(id, { exercise, count: 1, lastDate: s.startedAt })
        }
      }
    }
    return [...map.values()].sort((a, b) => b.lastDate - a.lastDate)
  }, [sessions, byId])

  return (
    <>
      <PageHeader title="Progrès" subtitle="Choisis un exercice" />
      <div className="flex flex-col gap-2 px-4 pb-6">
        {sessions !== undefined && usages.length === 0 && (
          <EmptyState icon={TrendingUp} title="Pas encore de données">
            Termine ta première séance pour voir tes courbes et tes records ici.
          </EmptyState>
        )}
        {usages.map(({ exercise, count, lastDate }) => (
          <Link key={exercise.id} to={`/progres/${exercise.id}`} className={`${card} flex items-center gap-3 py-3 transition active:scale-[0.98]`}>
            <div className="min-w-0 flex-1">
              <p className="truncate font-black">{exercise.name}</p>
              <div className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
                <MuscleChip group={exercise.muscleGroup} />
                {plural(count, 'séance')} · {formatRelativeDay(lastDate)}
              </div>
            </div>
            <ChevronRight className="text-zinc-400" />
          </Link>
        ))}
      </div>
    </>
  )
}
