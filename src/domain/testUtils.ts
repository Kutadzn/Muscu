import type { Session, SetEntry } from './types'

/**
 * Petites fabriques pour écrire des tests lisibles.
 * Ex. : set(10, 40) = 10 reps à 40 kg, validée.
 */
export function set(reps: number, weight: number, extra: Partial<SetEntry> = {}): SetEntry {
  return { reps, weight, done: true, warmup: false, ...extra }
}

/** Séance terminée avec, pour chaque id d'exercice, ses séries. */
export function session(id: number, startedAt: number, exercises: Record<number, SetEntry[]>): Session {
  const list = Object.entries(exercises).map(([exerciseId, sets], i) => ({
    uid: `u${id}-${i}`,
    exerciseId: Number(exerciseId),
    sets,
  }))
  return {
    id,
    status: 'done',
    startedAt,
    endedAt: startedAt + 3_600_000,
    note: '',
    exercises: list,
    exerciseIds: list.map((e) => e.exerciseId),
  }
}

/** Timestamp d'une date locale, ex. at(2026, 11, 14) = 14 novembre 2026 à 18 h. */
export function at(year: number, month: number, day: number, hour = 18): number {
  return new Date(year, month - 1, day, hour).getTime()
}
