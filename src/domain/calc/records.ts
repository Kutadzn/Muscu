import type { ExerciseKind, Session, SetEntry } from '../types'
import { epley1RM } from './oneRepMax'
import { isWorkingSet, setsVolume } from './volume'

/**
 * Les quatre mesures suivies pour un exercice :
 * - maxWeight  : la charge la plus lourde sur une série (le lest pour le poids du corps)
 * - best1RM    : le meilleur 1RM estimé (Epley), seulement pour les exercices avec charge
 * - bestVolume : le plus gros volume sur UNE séance (voir `setVolume`)
 * - maxReps    : le plus de reps sur une série (ou de secondes pour un exercice chronométré)
 */
export type RecordType = 'maxWeight' | 'best1RM' | 'bestVolume' | 'maxReps'

/** Une valeur par type de record ; `null` = pas encore de donnée. */
export type RecordValues = Record<RecordType, number | null>

/** Records pertinents selon le type d'exercice (dans l'ordre d'affichage). */
export const RECORD_TYPES_BY_KIND: Record<ExerciseKind, readonly RecordType[]> = {
  weighted: ['maxWeight', 'best1RM', 'bestVolume'],
  bodyweight: ['maxReps', 'bestVolume', 'maxWeight'],
  timed: ['maxReps', 'bestVolume'],
}

export interface RecordBroken {
  exerciseId: number
  type: RecordType
  previous: number
  value: number
}

export function emptyRecords(): RecordValues {
  return { maxWeight: null, best1RM: null, bestVolume: null, maxReps: null }
}

/** Maximum d'une liste de nombres, ou `null` si la liste est vide. */
function maxOrNull(values: readonly number[]): number | null {
  return values.length === 0 ? null : Math.max(...values)
}

/**
 * Performances réalisées sur un ensemble de séries (typiquement : un exercice dans une séance).
 * Seules les séries de travail comptent (validées, hors échauffement).
 */
export function statsForSets(sets: readonly SetEntry[], kind: ExerciseKind): RecordValues {
  const working = sets.filter(isWorkingSet)
  if (working.length === 0) return emptyRecords()

  const weights = working.map((s) => s.weight).filter((w) => w > 0)
  const oneRMs =
    kind === 'weighted'
      ? working.map((s) => epley1RM(s.weight, s.reps)).filter((v): v is number => v !== null)
      : []

  return {
    maxWeight: maxOrNull(weights),
    best1RM: maxOrNull(oneRMs),
    bestVolume: setsVolume(working, kind),
    maxReps: maxOrNull(working.map((s) => s.reps)),
  }
}

/** Garde la meilleure valeur de chaque type entre deux jeux de records. */
export function mergeBest(a: RecordValues, b: RecordValues): RecordValues {
  const best = (x: number | null, y: number | null) =>
    x === null ? y : y === null ? x : Math.max(x, y)
  return {
    maxWeight: best(a.maxWeight, b.maxWeight),
    best1RM: best(a.best1RM, b.best1RM),
    bestVolume: best(a.bestVolume, b.bestVolume),
    maxReps: best(a.maxReps, b.maxReps),
  }
}

/** Toutes les séries d'un exercice dans une séance (il peut y apparaître plusieurs fois). */
export function setsOfExercise(session: Session, exerciseId: number): SetEntry[] {
  return session.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets)
}

/** Records d'un exercice sur un ensemble de séances (seules les séances terminées comptent). */
export function computeRecords(
  sessions: readonly Session[],
  exerciseId: number,
  kind: ExerciseKind,
): RecordValues {
  return sessions
    .filter((s) => s.status === 'done')
    .reduce(
      (acc, s) => mergeBest(acc, statsForSets(setsOfExercise(s, exerciseId), kind)),
      emptyRecords(),
    )
}

/**
 * Compare des performances aux records précédents.
 * Choix de conception : il faut un record précédent pour le « battre ».
 * La toute première fois qu'on fait un exercice ne déclenche donc pas de badge
 * (sinon la première séance serait remplie de faux records).
 */
export function findBrokenRecords(
  exerciseId: number,
  previous: RecordValues,
  current: RecordValues,
  kind: ExerciseKind,
): RecordBroken[] {
  const broken: RecordBroken[] = []
  for (const type of RECORD_TYPES_BY_KIND[kind]) {
    const prev = previous[type]
    const value = current[type]
    if (prev !== null && value !== null && value > prev) {
      broken.push({ exerciseId, type, previous: prev, value })
    }
  }
  return broken
}

/**
 * Records battus par chaque séance, en rejouant tout l'historique dans l'ordre chronologique.
 * Complexité linéaire en nombre de séries : on ne recalcule pas tout pour chaque séance.
 *
 * Les records sont toujours recalculés à partir de l'historique (jamais stockés) :
 * si on modifie ou supprime une ancienne séance, ils restent justes automatiquement.
 *
 * @returns une Map id de séance → records battus pendant cette séance.
 */
export function recordsBySession(
  sessions: readonly Session[],
  kinds: ReadonlyMap<number, ExerciseKind>,
): Map<number, RecordBroken[]> {
  const result = new Map<number, RecordBroken[]>()
  const best = new Map<number, RecordValues>()
  const chronological = sessions
    .filter((s) => s.status === 'done')
    .sort((a, b) => a.startedAt - b.startedAt)

  for (const session of chronological) {
    const broken: RecordBroken[] = []
    for (const exerciseId of new Set(session.exercises.map((e) => e.exerciseId))) {
      const kind = kinds.get(exerciseId) ?? 'weighted'
      const current = statsForSets(setsOfExercise(session, exerciseId), kind)
      const previous = best.get(exerciseId) ?? emptyRecords()
      broken.push(...findBrokenRecords(exerciseId, previous, current, kind))
      best.set(exerciseId, mergeBest(previous, current))
    }
    result.set(session.id, broken)
  }
  return result
}
