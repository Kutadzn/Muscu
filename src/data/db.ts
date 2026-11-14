import Dexie, { type EntityTable } from 'dexie'
import type { BodyEntry, Exercise, Program, Session, Setting } from '../domain/types'
import { seedExercises } from './seed'

/**
 * Base de données locale (IndexedDB, via Dexie).
 *
 * `EntityTable<T, 'id'>` donne des tables typées : `add()` accepte un objet sans id
 * (auto-incrémenté), et les lectures renvoient des objets avec id.
 */
export type MuscuDB = Dexie & {
  exercises: EntityTable<Exercise, 'id'>
  programs: EntityTable<Program, 'id'>
  sessions: EntityTable<Session, 'id'>
  bodyEntries: EntityTable<BodyEntry, 'id'>
  settings: EntityTable<Setting, 'key'>
}

export const db = new Dexie('muscu') as MuscuDB

/**
 * Schéma : on ne liste que la clé primaire et les champs INDEXÉS (ceux sur lesquels on
 * filtre/trie). Les autres champs sont stockés quand même, sans être déclarés.
 *  - `++id`          clé auto-incrémentée
 *  - `&date`         index unique (une mesure par jour)
 *  - `*exerciseIds`  index multi-valeurs : une entrée d'index par élément du tableau
 *
 * Pour faire évoluer le schéma plus tard : ajouter `db.version(2).stores({...})`
 * (sans modifier la version 1), Dexie migre tout seul.
 */
db.version(1).stores({
  exercises: '++id, muscleGroup, name',
  programs: '++id, position',
  sessions: '++id, status, startedAt, *exerciseIds',
  bodyEntries: '++id, &date',
  settings: 'key',
})

/** `populate` n'est appelé qu'une fois, à la création de la base : on y insère les exercices de base. */
db.on('populate', async (tx) => {
  await tx.table('exercises').bulkAdd(seedExercises())
})
