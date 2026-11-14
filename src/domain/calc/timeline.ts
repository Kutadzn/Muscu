import type { ExerciseKind, Session } from '../types'
import { setsOfExercise, statsForSets, type RecordValues } from './records'

export interface TimelinePoint extends RecordValues {
  sessionId: number
  date: number
}

/**
 * Évolution d'un exercice : un point par séance terminée où il a été fait,
 * dans l'ordre chronologique. Sert aux courbes de l'écran Progrès.
 */
export function exerciseTimeline(
  sessions: readonly Session[],
  exerciseId: number,
  kind: ExerciseKind,
): TimelinePoint[] {
  return sessions
    .filter((s) => s.status === 'done')
    .map((s) => ({ sessionId: s.id, date: s.startedAt, ...statsForSets(setsOfExercise(s, exerciseId), kind) }))
    .filter((p) => p.bestVolume !== null) // null = aucune série de travail sur cet exercice
    .sort((a, b) => a.date - b.date)
}
