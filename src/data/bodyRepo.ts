import type { BodyEntry } from '../domain/types'
import { db } from './db'

export type BodyInput = Omit<BodyEntry, 'id'>

/** Mesures triées par date croissante (ordre naturel pour une courbe). */
export async function listBodyEntries(): Promise<BodyEntry[]> {
  return db.bodyEntries.orderBy('date').toArray()
}

/** Ajoute la mesure du jour, ou remplace celle déjà saisie à cette date. */
export async function saveBodyEntry(input: BodyInput): Promise<void> {
  await db.transaction('rw', db.bodyEntries, async () => {
    const existing = await db.bodyEntries.where('date').equals(input.date).first()
    if (existing) await db.bodyEntries.put({ ...input, id: existing.id })
    else await db.bodyEntries.add(input)
  })
}

export async function deleteBodyEntry(id: number): Promise<void> {
  await db.bodyEntries.delete(id)
}
