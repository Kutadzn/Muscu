import { findLastPerformance } from '../domain/calc/lastPerformance'
import { addExercise, createSession, finishSession } from '../domain/sessionOps'
import type { Program, Session } from '../domain/types'
import { db } from './db'

/** La séance en cours, s'il y en a une. */
export async function getActiveSession(): Promise<Session | undefined> {
  return db.sessions.where('status').equals('active').first()
}

/** Toutes les séances terminées, de la plus récente à la plus ancienne. */
export async function listDoneSessions(): Promise<Session[]> {
  const sessions = await db.sessions.orderBy('startedAt').reverse().toArray()
  return sessions.filter((s) => s.status === 'done')
}

export async function getSession(id: number): Promise<Session | undefined> {
  return db.sessions.get(id)
}

/** Séances terminées contenant au moins un des exercices donnés (utilise l'index multi-valeurs). */
export async function sessionsWithExercises(exerciseIds: readonly number[]): Promise<Session[]> {
  if (exerciseIds.length === 0) return []
  const sessions = await db.sessions.where('exerciseIds').anyOf([...exerciseIds]).distinct().toArray()
  return sessions.filter((s) => s.status === 'done')
}

/**
 * Démarre une séance (vide ou depuis un programme).
 * S'il y a déjà une séance en cours, on la renvoie au lieu d'en créer une deuxième.
 */
export async function startSession(program?: Program): Promise<number> {
  return db.transaction('rw', db.sessions, async () => {
    const active = await getActiveSession()
    if (active) return active.id
    const history = program ? await sessionsWithExercises(program.items.map((i) => i.exerciseId)) : []
    const draft = createSession(Date.now(), (id) => findLastPerformance(history, id)?.sets ?? null, program)
    return db.sessions.add(draft)
  })
}

/**
 * Applique une opération (voir domain/sessionOps.ts) à une séance et l'enregistre.
 * La lecture et l'écriture sont dans la même transaction : deux taps rapides
 * ne peuvent pas s'écraser l'un l'autre.
 */
export async function updateSession(id: number, op: (s: Session) => Session): Promise<void> {
  await db.transaction('rw', db.sessions, async () => {
    const session = await db.sessions.get(id)
    if (session) await db.sessions.put(op(session))
  })
}

/**
 * Ajoute un exercice à une séance, avec ses séries pré-remplies d'après la dernière fois.
 */
export async function addExerciseToSession(sessionId: number, exerciseId: number): Promise<void> {
  const history = await sessionsWithExercises([exerciseId])
  const last = findLastPerformance(history, exerciseId, sessionId)?.sets ?? null
  await updateSession(sessionId, (s) => addExercise(s, exerciseId, last))
}

export async function finish(id: number): Promise<void> {
  await updateSession(id, (s) => finishSession(s, Date.now()))
}

export async function deleteSession(id: number): Promise<void> {
  await db.sessions.delete(id)
}
