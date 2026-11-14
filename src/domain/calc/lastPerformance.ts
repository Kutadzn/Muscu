import { formatKg, formatNumber, formatSeconds } from '../format'
import type { ExerciseKind, Session, SetEntry } from '../types'
import { setsOfExercise } from './records'
import { isWorkingSet } from './volume'

export interface LastPerformance {
  sessionId: number
  date: number
  /** Séries de travail uniquement. */
  sets: SetEntry[]
}

/**
 * Dernière séance terminée où l'exercice a été fait (avec au moins une série de travail).
 * @param excludeSessionId séance à ignorer (en général la séance en cours ou celle qu'on consulte).
 */
export function findLastPerformance(
  sessions: readonly Session[],
  exerciseId: number,
  excludeSessionId?: number,
): LastPerformance | null {
  let best: LastPerformance | null = null
  for (const s of sessions) {
    if (s.status !== 'done' || s.id === excludeSessionId) continue
    if (best !== null && s.startedAt <= best.date) continue
    const sets = setsOfExercise(s, exerciseId).filter(isWorkingSet)
    if (sets.length > 0) best = { sessionId: s.id, date: s.startedAt, sets }
  }
  return best
}

const allEqual = (values: readonly number[]) => values.every((v) => v === values[0])

/**
 * Résumé compact d'une liste de séries :
 * - « 3×10 à 40 kg »         (mêmes reps, même poids)
 * - « 10-10-8 à 40 kg »      (même poids, reps différentes)
 * - « 10×40, 8×42,5 kg »     (poids différents)
 * - « 3×12 » / « 3×8 lest 10 kg » pour le poids du corps
 * - « 3×45 s » pour un exercice chronométré
 */
export function summarizeSets(sets: readonly SetEntry[], kind: ExerciseKind): string {
  const working = sets.filter(isWorkingSet)
  const first = working[0]
  if (!first) return ''
  const reps = working.map((s) => s.reps)
  const weights = working.map((s) => s.weight)

  if (kind === 'timed') {
    return allEqual(reps)
      ? `${working.length}×${formatSeconds(first.reps)}`
      : reps.map(formatSeconds).join(', ')
  }

  if (allEqual(weights)) {
    const repsPart = allEqual(reps) ? `${working.length}×${first.reps}` : reps.join('-')
    if (kind === 'bodyweight') return first.weight > 0 ? `${repsPart} lest ${formatKg(first.weight)}` : repsPart
    return `${repsPart} à ${formatKg(first.weight)}`
  }

  if (kind === 'bodyweight') {
    return working.map((s) => (s.weight > 0 ? `${s.reps} (+${formatNumber(s.weight)})` : `${s.reps}`)).join(', ')
  }
  return `${working.map((s) => `${s.reps}×${formatNumber(s.weight)}`).join(', ')} kg`
}
