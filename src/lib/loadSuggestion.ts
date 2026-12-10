/**
 * Ce qui s'affiche sous le nom d'un exercice en seance.
 *
 * Avant la premiere serie : la cible du jour (« Viser 62,5 kg × 8 »), d'un
 * toucher reportee dans les series a faire. Ensuite : l'ecart avec la derniere
 * fois (« +2,5 kg depuis mardi »).
 */

import type { Equipment, WorkoutSet } from '@/types/domain';
import { suggestProgression } from './progression';

const isWork = (s: WorkoutSet) => s.type !== 'echauffement';
const hasReps = (s: WorkoutSet): s is WorkoutSet & { reps: number } => s.reps !== null && s.reps > 0;

export interface Suggestion {
  weightKg: number | null;
  reps: number;
  /** 'up' : on monte. 'same' : on consolide ou on recule. */
  kind: 'up' | 'same';
}

/**
 * Cible du jour, tiree du moteur de surcharge (lib/progression) applique a la
 * derniere seance sur ce mouvement : il juge les reps tenues ET le RPE.
 */
export function suggestNext(
  previous: readonly WorkoutSet[],
  plannedReps: number | null,
  equipment: Equipment | undefined,
): Suggestion | null {
  const work = previous.filter(isWork).filter(hasReps);
  if (work.length === 0) return null;

  const top = Math.max(...work.map((s) => s.weightKg ?? 0));
  const minReps = Math.min(...work.map((s) => s.reps));
  const targetReps = plannedReps && plannedReps > 0 ? plannedReps : null;

  // Poids du corps : pas de charge a monter, on vise une rep de plus.
  if (top <= 0) return { weightKg: null, reps: Math.max(...work.map((s) => s.reps)) + 1, kind: 'up' };

  const verdict = suggestProgression({
    entry: { id: '', exerciseId: '', notes: '', restSec: 0, supersetGroup: null, order: 0, sets: work.map((s) => ({ ...s, done: true })) },
    targetSets: null,
    targetReps,
    usesBar: equipment === 'barre',
  });
  if (verdict.kind === 'donnees-insuffisantes' || verdict.nextWeightKg === undefined) return null;

  const reps = verdict.kind === 'reps' ? (verdict.nextReps ?? minReps) : (targetReps ?? minReps);
  return {
    weightKg: roundLoad(verdict.nextWeightKg),
    reps,
    kind: verdict.kind === 'charge' ? 'up' : 'same',
  };
}

const roundLoad = (kg: number) => Math.round(kg * 100) / 100;

export type Comparison =
  | { kind: 'weight'; deltaKg: number }
  | { kind: 'reps'; deltaReps: number };

/** Ecart entre la meilleure serie validee du jour et celle de la derniere fois. */
export function compareWithPrevious(
  today: readonly WorkoutSet[],
  previous: readonly WorkoutSet[],
): Comparison | null {
  const doneToday = today.filter((s) => s.done).filter(isWork).filter(hasReps);
  const before = previous.filter(isWork).filter(hasReps);
  if (doneToday.length === 0 || before.length === 0) return null;

  const best = (sets: readonly (WorkoutSet & { reps: number })[]) => {
    const w = Math.max(...sets.map((s) => s.weightKg ?? 0));
    const r = Math.max(...sets.filter((s) => (s.weightKg ?? 0) === w).map((s) => s.reps));
    return { w, r };
  };
  const now = best(doneToday);
  const then = best(before);

  if (now.w !== then.w) return { kind: 'weight', deltaKg: roundLoad(now.w - then.w) };
  return { kind: 'reps', deltaReps: now.r - then.r };
}

const WEEKDAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });
const SHORT_DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

/** « tout à l'heure », « hier », « mardi » dans la semaine, « le 3 déc. » au-dela. */
export function sinceLabel(at: number, now: number = Date.now()): string {
  const day = (t: number) => {
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  };
  const days = Math.round((day(now) - day(at)) / 86_400_000);
  if (days <= 0) return 'tout à l’heure';
  if (days === 1) return 'hier';
  return days < 7 ? WEEKDAY.format(at) : `le ${SHORT_DATE.format(at)}`;
}
