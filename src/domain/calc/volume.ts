import type { ExerciseKind, Session, SetEntry } from '../types'

/**
 * Une série compte dans les statistiques (volume, records, « dernière fois »)
 * si elle est validée, n'est pas un échauffement et contient au moins une rep.
 */
export function isWorkingSet(set: SetEntry): boolean {
  return set.done && !set.warmup && set.reps > 0
}

/**
 * « Volume » d'une série, selon le type d'exercice :
 * - avec charge : reps × kg (le tonnage classique)
 * - poids du corps : nombre de reps (le lest éventuel est suivi à part, en record de poids)
 * - durée : nombre de secondes
 */
export function setVolume(set: SetEntry, kind: ExerciseKind): number {
  return kind === 'weighted' ? set.reps * set.weight : set.reps
}

/** Somme du volume des séries de travail d'une liste de séries. */
export function setsVolume(sets: readonly SetEntry[], kind: ExerciseKind): number {
  return sets.filter(isWorkingSet).reduce((sum, set) => sum + setVolume(set, kind), 0)
}

/**
 * Tonnage total d'une séance (en kg), c'est-à-dire Σ reps × kg.
 * Seuls les exercices avec charge comptent : additionner des secondes de gainage
 * à des kilos n'aurait aucun sens.
 *
 * @param kinds type de chaque exercice ; un exercice inconnu est considéré « avec charge ».
 */
export function sessionTonnage(session: Session, kinds: ReadonlyMap<number, ExerciseKind>): number {
  let total = 0
  for (const ex of session.exercises) {
    const kind = kinds.get(ex.exerciseId) ?? 'weighted'
    if (kind === 'weighted') total += setsVolume(ex.sets, kind)
  }
  return total
}

/** Nombre de séries de travail d'une séance. */
export function countWorkingSets(session: Session): number {
  return session.exercises.reduce((n, ex) => n + ex.sets.filter(isWorkingSet).length, 0)
}
