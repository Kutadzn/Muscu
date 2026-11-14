import type { Exercise } from '../domain/types'
import { db } from './db'

export type ExerciseInput = Pick<Exercise, 'name' | 'muscleGroup' | 'kind'>

export async function listExercises(): Promise<Exercise[]> {
  return db.exercises.toArray()
}

export async function addExercise(input: ExerciseInput): Promise<number> {
  return db.exercises.add({ ...input, name: input.name.trim(), isCustom: true, archived: false })
}

export async function updateExercise(id: number, input: ExerciseInput): Promise<void> {
  await db.exercises.update(id, { ...input, name: input.name.trim() })
}

/** true si l'exercice apparaît dans au moins une séance ou un programme. */
async function isUsed(id: number): Promise<boolean> {
  const inSessions = await db.sessions.where('exerciseIds').equals(id).count()
  if (inSessions > 0) return true
  const programs = await db.programs.toArray()
  return programs.some((p) => p.items.some((i) => i.exerciseId === id))
}

/**
 * Supprime un exercice. S'il est déjà utilisé, on l'archive à la place :
 * il disparaît des listes de choix mais l'historique reste lisible.
 * @returns 'deleted' ou 'archived'
 */
export async function deleteExercise(id: number): Promise<'deleted' | 'archived'> {
  return db.transaction('rw', db.exercises, db.sessions, db.programs, async () => {
    if (await isUsed(id)) {
      await db.exercises.update(id, { archived: true })
      return 'archived' as const
    }
    await db.exercises.delete(id)
    return 'deleted' as const
  })
}

export async function restoreExercise(id: number): Promise<void> {
  await db.exercises.update(id, { archived: false })
}
