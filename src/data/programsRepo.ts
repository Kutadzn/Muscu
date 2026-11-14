import type { Program, ProgramItem } from '../domain/types'
import { newUid } from '../domain/uid'
import { db } from './db'

export async function listPrograms(): Promise<Program[]> {
  return db.programs.orderBy('position').toArray()
}

/** Crée un programme vide en fin de liste. */
export async function createProgram(name: string): Promise<number> {
  const last = await db.programs.orderBy('position').last()
  return db.programs.add({
    name: name.trim(),
    position: (last?.position ?? -1) + 1,
    items: [],
    createdAt: Date.now(),
  })
}

export async function renameProgram(id: number, name: string): Promise<void> {
  await db.programs.update(id, { name: name.trim() })
}

export async function setProgramItems(id: number, items: ProgramItem[]): Promise<void> {
  await db.programs.update(id, { items })
}

/** Duplique un programme, juste après l'original. Les uid sont régénérés. */
export async function duplicateProgram(id: number): Promise<number | undefined> {
  return db.transaction('rw', db.programs, async () => {
    const source = await db.programs.get(id)
    if (!source) return undefined
    // Décale les programmes suivants pour faire de la place
    await db.programs.where('position').above(source.position).modify((p) => {
      p.position += 1
    })
    return db.programs.add({
      name: `${source.name} (copie)`,
      position: source.position + 1,
      items: source.items.map((i) => ({ ...i, uid: newUid() })),
      createdAt: Date.now(),
    })
  })
}

export async function deleteProgram(id: number): Promise<void> {
  await db.programs.delete(id)
}

/** Enregistre un nouvel ordre de programmes (positions 0, 1, 2…). */
export async function reorderPrograms(orderedIds: readonly number[]): Promise<void> {
  await db.transaction('rw', db.programs, async () => {
    await Promise.all(orderedIds.map((id, position) => db.programs.update(id, { position })))
  })
}
