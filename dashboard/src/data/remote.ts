/**
 * Lecture et ecriture de la sauvegarde en ligne.
 *
 * Le tableau de bord ne modifie qu'une chose : les programmes (routines et
 * dossiers) de la section Muscu. Tout le reste de la photo est renvoye tel
 * qu'il a ete lu.
 *
 * Ecriture sans conflit : la mise a jour ne passe que si la ligne en ligne
 * porte encore le `updated_at` lu au chargement. Si le telephone a envoye une
 * version entre-temps, rien n'est ecrit et l'utilisateur recharge. La version
 * remplacee, elle, n'est jamais perdue : la base en garde les 20 precedentes
 * (voir supabase/schema.sql, table snapshot_history).
 */
import { DB_VERSION } from '@/services/db';
import type { Routine, RoutineFolder } from '@/types/domain';
import { supabase } from './supabase';
import { parseMuscu, parseSante, type DashData, type SectionRow } from './types';

const TABLE = 'snapshots';
const DEVICE_ID = 'tableau-de-bord';

export class ConflictError extends Error {
  constructor() {
    super('Le programme a été modifié ailleurs depuis le chargement.');
    this.name = 'ConflictError';
  }
}

export class SchemaError extends Error {
  constructor() {
    super('L’app et le tableau de bord n’ont pas la même version.');
    this.name = 'SchemaError';
  }
}

export async function loadAll(): Promise<DashData> {
  const { data, error } = await supabase().from(TABLE).select('section, updated_at, schema_version, payload');
  if (error) throw error;
  const rows = (data ?? []) as Array<SectionRow & { section: string }>;
  const muscu = rows.find((r) => r.section === 'muscu') ?? null;
  const sante = rows.find((r) => r.section === 'sante') ?? null;
  return {
    muscu: parseMuscu(muscu),
    sante: parseSante(sante),
    seen: { muscu: muscu?.updated_at ?? null, sante: sante?.updated_at ?? null },
    muscuSchema: muscu?.schema_version ?? null,
    loadedAt: Date.now(),
    demo: false,
  };
}

export interface ProgramPatch {
  routines: Routine[];
  folders: RoutineFolder[];
}

/** Enregistre les programmes. Renvoie le nouveau `updated_at`. */
export async function saveProgram(patch: ProgramPatch, seen: string): Promise<string> {
  const { data: row, error } = await supabase()
    .from(TABLE)
    .select('updated_at, schema_version, payload')
    .eq('section', 'muscu')
    .maybeSingle();
  if (error) throw error;
  const current = row as SectionRow | null;
  if (!current || current.updated_at !== seen) throw new ConflictError();
  // Une app plus recente a peut-etre change la forme des routines : on n'ecrit
  // jamais dans un schema qu'on ne connait pas.
  if (current.schema_version !== DB_VERSION) throw new SchemaError();

  const stores = { ...(current.payload.stores ?? {}), routines: patch.routines, routineFolders: patch.folders };
  const { data: written, error: writeError } = await supabase()
    .from(TABLE)
    .update({ payload: { ...current.payload, stores }, device_id: DEVICE_ID })
    .eq('section', 'muscu')
    .eq('updated_at', seen)
    .select('updated_at');
  if (writeError) throw writeError;
  // Zero ligne : le telephone a ecrit entre notre lecture et notre ecriture.
  const updatedAt = (written as Array<{ updated_at: string }> | null)?.[0]?.updated_at;
  if (!updatedAt) throw new ConflictError();
  return updatedAt;
}

export interface SavedVersion {
  id: number;
  savedAt: string;
  deviceId: string;
  routines: Routine[];
  folders: RoutineFolder[];
}

/** Les versions precedentes de la section Muscu (20 au plus), les plus recentes d'abord. */
export async function listVersions(): Promise<SavedVersion[]> {
  const { data, error } = await supabase()
    .from('snapshot_history')
    .select('id, saved_at, device_id, payload')
    .eq('section', 'muscu')
    .order('saved_at', { ascending: false })
    .limit(20);
  if (error) throw error;
  return ((data ?? []) as Array<{ id: number; saved_at: string; device_id: string; payload: SectionRow['payload'] }>).map(
    (v) => {
      const parsed = parseMuscu({ updated_at: v.saved_at, schema_version: 0, payload: v.payload });
      return { id: v.id, savedAt: v.saved_at, deviceId: v.device_id, routines: parsed.routines, folders: parsed.folders };
    },
  );
}


/** Date de derniere ecriture de chaque section : de quoi savoir s'il faut relire, sans tout telecharger. */
export async function heads(): Promise<Record<string, string>> {
  const { data, error } = await supabase().from(TABLE).select('section, updated_at');
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((r) => [r.section as string, r.updated_at as string]));
}
