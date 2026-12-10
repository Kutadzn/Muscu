/**
 * Ce qui part dans la sauvegarde en ligne, section par section.
 *
 * Une « photo » complete de chaque section, et non des lignes une a une : un
 * seul utilisateur, quelques appareils, des volumes modestes. La photo se
 * restaure d'un bloc, comme la sauvegarde fichier de Réglages, et ne peut donc
 * pas laisser une base a moitie fusionnee.
 *
 * Restent sur l'appareil :
 * - Muscu : les records (recalcules a chaque demarrage depuis l'historique),
 *   la seance en cours (elle appartient au telephone qui la mene) et la file
 *   d'envoi technique ;
 * - Santé : les photos de progression (des fichiers image, trop lourds).
 */

import type { IDBPDatabase } from 'idb';
import { DB_VERSION as MUSCU_DB_VERSION, getDb as getMuscuDb } from '@/services/db';
import { getDB as getSanteDb } from '@nutrition/services/db';

export type SectionId = 'muscu' | 'sante';

export const SECTION_IDS: readonly SectionId[] = ['muscu', 'sante'];

export const SECTION_LABELS: Record<SectionId, string> = {
  muscu: 'Muscu',
  sante: 'Santé',
};

/** Contenu d'une photo : les magasins de la base IndexedDB de la section. */
export interface SectionPayload {
  stores?: Record<string, unknown[]>;
}

interface SectionDef {
  dbName: string;
  /** Version du schema : deux appareils ne s'echangent que des photos de meme version. */
  schema: number;
  open: () => Promise<IDBPDatabase<never>>;
  /** Magasins propres a l'appareil, jamais envoyes ni ecrases. */
  local: readonly string[];
  hasData: (stores: Record<string, unknown[]>) => boolean;
}


const count = (stores: Record<string, unknown[]>, name: string) => stores[name]?.length ?? 0;

export const SECTIONS: Record<SectionId, SectionDef> = {
  muscu: {
    dbName: 'gymtrack',
    schema: MUSCU_DB_VERSION,
    open: getMuscuDb as unknown as () => Promise<IDBPDatabase<never>>,
    local: ['records', 'activeSession', 'datacheckOutbox'],
    // La bibliotheque d'exercices livree avec l'app ne compte pas : seuls les
    // mouvements crees a la main sont « des donnees a soi ».
    hasData: (s) =>
      count(s, 'workouts') + count(s, 'routines') + count(s, 'routineFolders') > 0 ||
      (s.exercises ?? []).some((e) => (e as { isCustom?: boolean }).isCustom),
  },
  sante: {
    dbName: 'macrotrack',
    schema: 1,
    open: getSanteDb as unknown as () => Promise<IDBPDatabase<never>>,
    local: ['photos'],
    hasData: (s) =>
      count(s, 'profile') + count(s, 'meals') + count(s, 'weights') + count(s, 'measurements') + count(s, 'combos') > 0,
  },
};

/** Section a laquelle appartient une base IndexedDB, et si ce magasin se synchronise. */
export function sectionOfStore(dbName: string, storeName: string): SectionId | null {
  for (const id of SECTION_IDS) {
    const def = SECTIONS[id];
    if (def.dbName === dbName) {
      return def.local.includes(storeName) ? null : id;
    }
  }
  return null;
}


export async function readSection(id: SectionId): Promise<SectionPayload> {
  const def = SECTIONS[id];
  const db = await def.open();
  const stores: Record<string, unknown[]> = {};
  for (const name of Array.from(db.objectStoreNames)) {
    if (def.local.includes(name)) continue;
    stores[name] = await db.getAll(name as never);
  }
  return { stores };
}

export function payloadHasData(id: SectionId, payload: SectionPayload): boolean {
  const def = SECTIONS[id];
  return def.hasData(payload.stores ?? {});
}

/**
 * Remplace la section par la photo. Une seule transaction par base : une
 * restauration interrompue ne laisse jamais une base a moitie ecrasee.
 */
export async function writeSection(id: SectionId, payload: SectionPayload): Promise<void> {
  const def = SECTIONS[id];
  const db = await def.open();
  const stores = payload.stores ?? {};
  const names = Array.from(db.objectStoreNames).filter((n) => !def.local.includes(n) && n in stores);
  if (names.length === 0) return;
  const tx = db.transaction(names as never[], 'readwrite');
  for (const name of names) {
    const store = tx.objectStore(name as never);
    await store.clear();
    for (const item of stores[name] ?? []) await store.put(item as never);
  }
  await tx.done;
}
