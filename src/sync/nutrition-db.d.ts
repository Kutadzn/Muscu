/**
 * La section Santé a son propre tsconfig (exclue de celui-ci) : on declare ici
 * la seule chose que la synchro lui emprunte, l'ouverture de sa base.
 */
declare module '@nutrition/services/db' {
  import type { IDBPDatabase } from 'idb';
  export function getDB(): Promise<IDBPDatabase<unknown>>;
}
