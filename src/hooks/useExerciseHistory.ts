import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { sessionsWithExercises } from '../data/sessionsRepo'
import { findLastPerformance, type LastPerformance } from '../domain/calc/lastPerformance'
import { computeRecords, type RecordValues } from '../domain/calc/records'
import type { ExerciseKind } from '../domain/types'

/**
 * Pour une liste d'exercices : leur « dernière fois » et leurs records,
 * calculés sur l'historique (hors séance `excludeSessionId`, typiquement la séance en cours).
 */
export function useExerciseHistory(
  exerciseIds: readonly number[],
  kinds: ReadonlyMap<number, ExerciseKind>,
  excludeSessionId?: number,
) {
  // Clé stable pour useLiveQuery : un nouveau tableau à chaque rendu relancerait la requête.
  const idsKey = [...new Set(exerciseIds)].sort((a, b) => a - b).join(',')
  const history = useLiveQuery(
    () => sessionsWithExercises(idsKey ? idsKey.split(',').map(Number) : []),
    [idsKey],
  )

  return useMemo(() => {
    const lastPerf = new Map<number, LastPerformance | null>()
    const records = new Map<number, RecordValues>()
    const others = (history ?? []).filter((s) => s.id !== excludeSessionId)
    for (const id of idsKey ? idsKey.split(',').map(Number) : []) {
      lastPerf.set(id, findLastPerformance(others, id))
      records.set(id, computeRecords(others, id, kinds.get(id) ?? 'weighted'))
    }
    return { lastPerf, records, loaded: history !== undefined }
  }, [history, idsKey, kinds, excludeSessionId])
}
