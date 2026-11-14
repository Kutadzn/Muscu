import { prefillNextSet, prefillSets } from './calc/prefill'
import { isWorkingSet } from './calc/volume'
import type { Program, Session, SessionExercise, SetEntry } from './types'
import { newUid } from './uid'

/**
 * Opérations sur une séance, sous forme de fonctions pures et immuables :
 * chacune reçoit une séance et renvoie une NOUVELLE séance, sans modifier l'originale.
 * Avantages : faciles à tester, et la couche données n'a qu'à enregistrer le résultat.
 */

/** Fonction qui donne les séries de la dernière fois pour un exercice (ou null). */
export type LastSetsLookup = (exerciseId: number) => SetEntry[] | null

/** Recalcule la liste dénormalisée `exerciseIds` (sans doublons). */
function withExerciseIds(session: Session): Session {
  return { ...session, exerciseIds: [...new Set(session.exercises.map((e) => e.exerciseId))] }
}

/** Applique `fn` à un exercice de la séance, repéré par son uid. */
function mapExercise(session: Session, uid: string, fn: (ex: SessionExercise) => SessionExercise): Session {
  return { ...session, exercises: session.exercises.map((ex) => (ex.uid === uid ? fn(ex) : ex)) }
}

/** Nouvelle séance (sans id : c'est la base de données qui l'attribue). */
export function createSession(
  now: number,
  lastSets: LastSetsLookup,
  program?: Program,
): Omit<Session, 'id'> {
  const exercises: SessionExercise[] = (program?.items ?? []).map((item) => {
    const target = { sets: item.sets, repMin: item.repMin, repMax: item.repMax }
    return { uid: newUid(), exerciseId: item.exerciseId, target, sets: prefillSets(lastSets(item.exerciseId), target) }
  })
  return {
    status: 'active',
    startedAt: now,
    note: '',
    exercises,
    exerciseIds: [...new Set(exercises.map((e) => e.exerciseId))],
    ...(program ? { programId: program.id, programName: program.name } : {}),
  }
}

export function addExercise(session: Session, exerciseId: number, lastSets: SetEntry[] | null): Session {
  const ex: SessionExercise = { uid: newUid(), exerciseId, sets: prefillSets(lastSets) }
  return withExerciseIds({ ...session, exercises: [...session.exercises, ex] })
}

export function removeExercise(session: Session, uid: string): Session {
  return withExerciseIds({ ...session, exercises: session.exercises.filter((e) => e.uid !== uid) })
}

/** Déplace un exercice d'un cran vers le haut (-1) ou le bas (+1). */
export function moveExercise(session: Session, uid: string, direction: -1 | 1): Session {
  const index = session.exercises.findIndex((e) => e.uid === uid)
  return index === -1 ? session : { ...session, exercises: moveItem(session.exercises, index, direction) }
}

export function addSet(session: Session, uid: string, lastSets: SetEntry[] | null): Session {
  return mapExercise(session, uid, (ex) => ({
    ...ex,
    sets: [...ex.sets, prefillNextSet(ex.sets, lastSets, ex.target?.repMin)],
  }))
}

export function removeSet(session: Session, uid: string, index: number): Session {
  return mapExercise(session, uid, (ex) => ({ ...ex, sets: ex.sets.filter((_, i) => i !== index) }))
}

export function updateSet(session: Session, uid: string, index: number, patch: Partial<SetEntry>): Session {
  return mapExercise(session, uid, (ex) => ({
    ...ex,
    sets: ex.sets.map((s, i) => (i === index ? { ...s, ...patch } : s)),
  }))
}

/**
 * Valide / dévalide une série.
 * Quand on valide une série, on reporte son poids et ses reps sur la série suivante
 * si celle-ci n'est pas encore faite : si on a monté la charge sur la série 1,
 * la série 2 est déjà prête avec la nouvelle charge.
 */
export function toggleSetDone(session: Session, uid: string, index: number, now: number): Session {
  return mapExercise(session, uid, (ex) => {
    const set = ex.sets[index]
    if (!set) return ex
    const done = !set.done
    const sets = ex.sets.map((s, i) => {
      if (i === index) return done ? { ...s, done, completedAt: now } : { ...s, done, completedAt: undefined }
      if (done && i === index + 1 && !s.done && !set.warmup) return { ...s, reps: set.reps, weight: set.weight }
      return s
    })
    return { ...ex, sets }
  })
}

export function setNote(session: Session, note: string): Session {
  return { ...session, note }
}

/**
 * Termine la séance : on ne garde que les séries validées (et les exercices qui en ont),
 * puis on passe le statut à `done`.
 */
export function finishSession(session: Session, now: number): Session {
  const exercises = session.exercises
    .map((ex) => ({ ...ex, sets: ex.sets.filter((s) => s.done) }))
    .filter((ex) => ex.sets.length > 0)
  return withExerciseIds({ ...session, exercises, status: 'done', endedAt: now })
}

/** true si au moins une série de travail a été validée. */
export function hasWorkingSets(session: Session): boolean {
  return session.exercises.some((ex) => ex.sets.some(isWorkingSet))
}

/** Déplace l'élément `index` d'un cran dans un tableau (copie). Hors limites → copie inchangée. */
export function moveItem<T>(items: readonly T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction
  const copy = [...items]
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) return copy
  const a = copy[index] as T
  copy[index] = copy[target] as T
  copy[target] = a
  return copy
}
