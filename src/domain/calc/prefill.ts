import type { SetEntry } from '../types'

/** Nombre de reps proposé quand on n'a aucune référence. */
export const DEFAULT_REPS = 10

function freshSet(reps: number, weight: number): SetEntry {
  return { reps, weight, done: false, warmup: false }
}

/**
 * Valeurs pré-remplies pour une nouvelle série :
 * 1. on recopie la série précédente de l'exercice en cours ;
 * 2. sinon, la série de même rang lors de la dernière séance ;
 * 3. sinon, le bas de la fourchette visée par le programme, à vide.
 */
export function prefillNextSet(
  current: readonly SetEntry[],
  lastTime: readonly SetEntry[] | null,
  targetRepMin?: number,
): SetEntry {
  const previous = current.at(-1)
  if (previous) return freshSet(previous.reps, previous.weight)
  const ref = lastTime?.[current.length] ?? lastTime?.at(-1)
  if (ref) return freshSet(ref.reps, ref.weight)
  return freshSet(targetRepMin ?? DEFAULT_REPS, 0)
}

/**
 * Séries préparées quand on ajoute un exercice à la séance :
 * - si le programme fixe un nombre de séries, on en prépare autant ;
 * - sinon, autant que la dernière fois (au moins une).
 * Chaque série reprend les valeurs de la dernière fois, au même rang si possible.
 * Rien n'est validé : il suffit ensuite d'un tap sur ✓ par série.
 */
export function prefillSets(
  lastTime: readonly SetEntry[] | null,
  target?: { sets: number; repMin: number },
): SetEntry[] {
  const count = target?.sets ?? Math.max(1, lastTime?.length ?? 1)
  const sets: SetEntry[] = []
  for (let i = 0; i < count; i++) {
    const ref = lastTime?.[i] ?? lastTime?.at(-1)
    sets.push(ref ? freshSet(ref.reps, ref.weight) : freshSet(target?.repMin ?? DEFAULT_REPS, 0))
  }
  return sets
}
