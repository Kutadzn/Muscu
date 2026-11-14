import { useMemo } from 'react'
import { recordsBySession } from '../domain/calc/records'
import { useDoneSessions, useExerciseMaps } from './useData'

/** Records battus par chaque séance terminée (Map id de séance → records). */
export function useRecordsBySession() {
  const sessions = useDoneSessions()
  const { kinds } = useExerciseMaps()
  return useMemo(() => recordsBySession(sessions ?? [], kinds), [sessions, kinds])
}
