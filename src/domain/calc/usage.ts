import { MUSCLE_GROUPS } from '../muscleGroups'
import type { Exercise, MuscleGroup, Session } from '../types'

export interface ExerciseUsage {
  exercise: Exercise
  /** Nombre de séances terminées où l'exercice apparaît. */
  count: number
  /** Date (timestamp) de la dernière séance où il a été fait. */
  lastDate: number
}

export interface GroupUsage {
  group: MuscleGroup
  /** Exercices pratiqués de ce groupe, du plus récent au plus ancien (puis par ordre alphabétique). */
  items: ExerciseUsage[]
}

/**
 * Exercices déjà pratiqués, regroupés par partie du corps (dans l'ordre habituel :
 * pecs, dos, épaules…). Les groupes sans aucun exercice pratiqué sont omis.
 */
export function usageByMuscleGroup(
  sessions: readonly Session[],
  exercises: ReadonlyMap<number, Exercise>,
): GroupUsage[] {
  const usage = new Map<number, ExerciseUsage>()
  for (const s of sessions) {
    if (s.status !== 'done') continue
    for (const id of new Set(s.exerciseIds)) {
      const exercise = exercises.get(id)
      if (!exercise) continue
      const u = usage.get(id)
      if (u) {
        u.count++
        u.lastDate = Math.max(u.lastDate, s.startedAt)
      } else {
        usage.set(id, { exercise, count: 1, lastDate: s.startedAt })
      }
    }
  }

  return MUSCLE_GROUPS.map((group) => ({
    group,
    items: [...usage.values()].filter((u) => u.exercise.muscleGroup === group).sort((a, b) => b.lastDate - a.lastDate || a.exercise.name.localeCompare(b.exercise.name, 'fr')),
  })).filter((g) => g.items.length > 0)
}
