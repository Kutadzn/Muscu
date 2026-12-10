import type { Exercise, Routine, RoutineFolder, Settings, Workout } from '@/types/domain';
import type { Food, Meal, Measurement, Profile, WeightEntry } from '@nutrition/types';

/**
 * Les donnees du tableau de bord : les memes magasins que dans l'app, lus
 * depuis la sauvegarde en ligne (une « photo » par section, cf. src/sync).
 */
export interface MuscuData {
  workouts: Workout[];
  routines: Routine[];
  folders: RoutineFolder[];
  exercises: Exercise[];
  settings: Settings | null;
}

export interface SanteData {
  profile: Profile | null;
  meals: Meal[];
  foods: Food[];
  weights: WeightEntry[];
  measurements: Measurement[];
}

export interface DashData {
  muscu: MuscuData;
  sante: SanteData;
  /** `updated_at` de chaque section telle qu'on l'a lue : la base des ecritures sans conflit. */
  seen: { muscu: string | null; sante: string | null };
  /** Version du schema de la section Muscu en ligne. */
  muscuSchema: number | null;
  loadedAt: number;
  demo: boolean;
}

export interface SectionRow {
  updated_at: string;
  schema_version: number;
  payload: { stores?: Record<string, unknown[]> };
}

const arr = <T,>(stores: Record<string, unknown[]> | undefined, name: string): T[] =>
  Array.isArray(stores?.[name]) ? (stores![name] as T[]) : [];

export function parseMuscu(row: SectionRow | null): MuscuData {
  const s = row?.payload?.stores;
  return {
    // Seules les seances terminees comptent : une seance en cours vit sur le telephone.
    workouts: arr<Workout>(s, 'workouts')
      .filter((w) => w.endedAt !== null)
      .sort((a, b) => a.startedAt - b.startedAt),
    routines: arr<Routine>(s, 'routines'),
    folders: arr<RoutineFolder>(s, 'routineFolders'),
    exercises: arr<Exercise>(s, 'exercises'),
    settings: arr<Settings>(s, 'settings')[0] ?? null,
  };
}

export function parseSante(row: SectionRow | null): SanteData {
  const s = row?.payload?.stores;
  return {
    profile: arr<Profile>(s, 'profile')[0] ?? null,
    meals: arr<Meal>(s, 'meals'),
    foods: arr<Food>(s, 'foods'),
    weights: arr<WeightEntry>(s, 'weights').sort((a, b) => a.date.localeCompare(b.date)),
    measurements: arr<Measurement>(s, 'measurements'),
  };
}
