import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from '../data/db'
import { listBodyEntries } from '../data/bodyRepo'
import { listExercises } from '../data/exercisesRepo'
import { listPrograms } from '../data/programsRepo'
import { getActiveSession, getSession, listDoneSessions } from '../data/sessionsRepo'
import { getSetting, type SettingKey, type SettingValue } from '../data/settingsRepo'
import type { Exercise, ExerciseKind } from '../domain/types'

/*
 * Hooks de lecture « en direct ».
 * `useLiveQuery` exécute la requête, puis la ré-exécute automatiquement dès que les
 * tables concernées changent (même depuis un autre onglet). Le composant se met donc
 * à jour tout seul après chaque écriture, sans gestion d'état manuelle.
 *
 * Particularité : la valeur vaut `undefined` pendant le premier chargement.
 */

export function useExercises(): Exercise[] | undefined {
  return useLiveQuery(listExercises)
}

/** Accès rapide aux exercices par id, et au type de chaque exercice (pour les calculs). */
export function useExerciseMaps() {
  const exercises = useExercises()
  return useMemo(() => {
    const byId = new Map<number, Exercise>()
    const kinds = new Map<number, ExerciseKind>()
    for (const e of exercises ?? []) {
      byId.set(e.id, e)
      kinds.set(e.id, e.kind)
    }
    return { exercises, byId, kinds, loaded: exercises !== undefined }
  }, [exercises])
}

export function usePrograms() {
  return useLiveQuery(listPrograms)
}

/** Un programme par id. `null` = introuvable. */
export function useProgram(id: number) {
  return useLiveQuery(async () => (await db.programs.get(id)) ?? null, [id])
}

/** La séance en cours. `null` = aucune (pour distinguer de `undefined` = chargement). */
export function useActiveSession() {
  return useLiveQuery(async () => (await getActiveSession()) ?? null)
}

export function useDoneSessions() {
  return useLiveQuery(listDoneSessions)
}

/** Une séance par id. `null` = introuvable. */
export function useSession(id: number) {
  return useLiveQuery(async () => (await getSession(id)) ?? null, [id])
}

export function useBodyEntries() {
  return useLiveQuery(listBodyEntries)
}

export function useSetting<K extends SettingKey>(key: K): SettingValue<K> | undefined {
  return useLiveQuery(() => getSetting(key), [key])
}
