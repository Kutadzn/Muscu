/**
 * Des donnees brutes aux chiffres affiches. Les calculs viennent de l'app
 * (memes definitions du volume, des records, de la tendance du poids) : le
 * tableau de bord et le telephone ne peuvent pas se contredire.
 */
import { recentRecords, weeklyStats } from '@/lib/analytics';
import { entryBestE1rm, entryVolume, entryWorkingSetCount, workoutVolume, workoutWorkingSetCount } from '@/lib/metrics';
import { MUSCLE_GROUP_ORDER } from '@/data/seedExercises';
import { rebuildRecords } from '@/lib/records';
import { daysTrainedThisWeek, startOfWeek } from '@/lib/weekly';
import type { Exercise, MuscleGroup, Workout } from '@/types/domain';
import { buildTrend } from '@nutrition/lib/trend';
import { effectiveTargets, macrosForItem, sumMacros, type MacroTotals } from '@nutrition/lib/nutrition';
import type { SanteData } from './types';

const DAY = 86_400_000;
const nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const kg = (n: number) => nf1.format(n).replace(/ /g, ' ');

export const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
};

/* ------------------------------------------------------------- muscu --- */

export interface DayLog {
  date: Date;
  volumeKg: number;
  sessions: number;
}

/** Chaque jour de l'annee civile en cours, jusqu'a aujourd'hui. */
export function yearDays(workouts: Workout[], now: Date): DayLog[] {
  const byDay = new Map<string, { volume: number; sessions: number }>();
  for (const w of workouts) {
    const k = dayKey(new Date(w.startedAt));
    const cur = byDay.get(k) ?? { volume: 0, sessions: 0 };
    byDay.set(k, { volume: cur.volume + workoutVolume(w), sessions: cur.sessions + 1 });
  }
  const out: DayLog[] = [];
  const today = dayStart(now);
  for (let d = new Date(now.getFullYear(), 0, 1); d <= today; d = addDays(d, 1)) {
    const v = byDay.get(dayKey(d));
    out.push({ date: d, volumeKg: Math.round(v?.volume ?? 0), sessions: v?.sessions ?? 0 });
  }
  return out;
}

export interface WeekStat {
  start: Date;
  volumeKg: number;
  sessions: number;
}

export function weeks(workouts: Workout[], count: number, now: Date): WeekStat[] {
  return weeklyStats(workouts, count, now).map((w) => ({
    start: new Date(w.start),
    volumeKg: w.volume,
    sessions: w.sessions,
  }));
}

/** Volume de la semaine passee AU MEME STADE (du lundi au meme jour). */
export function lastWeekSameStageKg(workouts: Workout[], now: Date): number {
  const from = startOfWeek(now).getTime() - 7 * DAY;
  const to = now.getTime() - 7 * DAY;
  return workouts
    .filter((w) => w.startedAt >= from && w.startedAt <= to)
    .reduce((s, w) => s + workoutVolume(w), 0);
}

export function thisWeekDays(workouts: Workout[], now: Date): boolean[] {
  return daysTrainedThisWeek(
    workouts.map((w) => w.startedAt),
    now,
  );
}

export interface RecordRow {
  exercise: string;
  value: string;
  kind: string;
  date: Date;
}

export function latestRecords(workouts: Workout[], exercises: Map<string, Exercise>, limit: number): RecordRow[] {
  const rows = recentRecords(rebuildRecords(workouts), exercises, limit * 4);
  const seen = new Set<string>();
  const out: RecordRow[] = [];
  for (const r of rows) {
    if (seen.has(r.exercise.id)) continue;
    seen.add(r.exercise.id);
    out.push({
      exercise: r.exercise.name,
      value: r.kind === 'volume' ? `${kg(Math.round(r.value))} kg` : `${kg(r.weightKg)} kg × ${r.reps}`,
      kind: r.kind === 'e1rm' ? `1RM est. ${kg(Math.round(r.value))} kg` : r.kind === 'charge' ? 'Charge' : 'Volume',
      date: new Date(r.achievedAt),
    });
    if (out.length === limit) break;
  }
  return out;
}

export interface WorkoutRow {
  id: string;
  date: Date;
  name: string;
  durationMin: number | null;
  sets: number;
  volumeKg: number;
  prs: number;
}

export function workoutRow(w: Workout): WorkoutRow {
  return {
    id: w.id,
    date: new Date(w.startedAt),
    name: w.name || 'Séance libre',
    durationMin: w.durationSec ? Math.round(w.durationSec / 60) : null,
    sets: workoutWorkingSetCount(w),
    volumeKg: Math.round(workoutVolume(w)),
    prs: w.entries.reduce((n, e) => n + e.sets.filter((s) => (s.prKinds?.length ?? 0) > 0).length, 0),
  };
}

/* ------------------------------------------------------------- sante --- */

export interface WeightPoint {
  date: Date;
  kg: number | null;
  trend: number;
}

/** Pesees et moyenne lissee sur 7 jours ; vide tant qu'il n'y a aucune pesee. */
export function weightSeries(sante: SanteData, days: number): WeightPoint[] {
  const trend = buildTrend(sante.weights, days, 7);
  const firstAvg = trend.find((p) => p.avg !== null)?.avg;
  if (firstAvg == null) return [];
  let last = firstAvg;
  const out: WeightPoint[] = [];
  for (const p of trend) {
    if (p.avg !== null) last = p.avg;
    // Avant la premiere pesee de la fenetre, rien a dessiner.
    if (out.length === 0 && p.avg === null) continue;
    out.push({ date: parseKey(p.date), kg: p.raw, trend: Math.round(last * 100) / 100 });
  }
  return out;
}

/** Calories et macros de chaque jour saisi, par date « AAAA-MM-JJ ». */
export function dailyMacros(sante: SanteData): Map<string, MacroTotals> {
  const foods = new Map(sante.foods.map((f) => [f.id, f]));
  const byDay = new Map<string, MacroTotals[]>();
  for (const meal of sante.meals) {
    const list = byDay.get(meal.date) ?? [];
    for (const item of meal.items) list.push(macrosForItem(foods.get(item.foodId), item));
    byDay.set(meal.date, list);
  }
  return new Map([...byDay].map(([k, v]) => [k, sumMacros(v)]));
}

export function targets(sante: SanteData) {
  return sante.profile ? effectiveTargets(sante.profile) : null;
}

/**
 * Moyenne des calories sur les 7 jours COMPLETS precedents (aujourd'hui
 * n'est pas fini), en ne comptant que les jours saisis.
 */
export function caloriesAvg(days: Map<string, MacroTotals>, now: Date, span = 7): number | null {
  const vals: number[] = [];
  for (let i = 1; i <= span; i++) {
    const v = days.get(dayKey(addDays(now, -i)))?.kcal;
    if (v !== undefined && v > 0) vals.push(v);
  }
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

export function caloriesLastDays(days: Map<string, MacroTotals>, now: Date, n: number): number[] {
  return Array.from({ length: n }, (_, i) => days.get(dayKey(addDays(now, -(n - i))))?.kcal ?? 0);
}

/* ------------------------------------------------- muscles et semaines --- */

/** Lundi 0 h de la semaine de `d`. */
export const mondayOf = (d: Date) => addDays(dayStart(d), -((d.getDay() + 6) % 7));

/** Les `count` derniers lundis, du plus ancien a celui de cette semaine. */
export function weekStarts(count: number, now: Date): Date[] {
  const last = mondayOf(now);
  return Array.from({ length: count }, (_, i) => addDays(last, -7 * (count - 1 - i)));
}

const weekIndex = (starts: Date[], at: number) => {
  const first = starts[0]!.getTime();
  const i = Math.floor((mondayOf(new Date(at)).getTime() - first) / (7 * DAY) + 0.01);
  return i >= 0 && i < starts.length ? i : -1;
};

export interface MuscleRow {
  group: MuscleGroup;
  /** Series effectives par semaine (meme compte que l'app : une degressive = un effort). */
  sets: number[];
  total: number;
  volumeKg: number;
  /** Derniere seance ou le muscle a travaille, toutes periodes confondues. */
  lastAt: number | null;
}

/** Series par muscle et par semaine, tous les groupes (meme ceux a zero) sauf le cardio. */
export function muscleWeeks(
  workouts: Workout[],
  groupOf: (exerciseId: string) => MuscleGroup | undefined,
  starts: Date[],
): MuscleRow[] {
  const rows = new Map<MuscleGroup, MuscleRow>(
    MUSCLE_GROUP_ORDER.filter((g) => g !== 'cardio').map((g) => [
      g,
      { group: g, sets: starts.map(() => 0), total: 0, volumeKg: 0, lastAt: null },
    ]),
  );
  for (const w of workouts) {
    const wi = weekIndex(starts, w.startedAt);
    for (const e of w.entries) {
      const row = rows.get(groupOf(e.exerciseId) as MuscleGroup);
      if (!row) continue;
      const n = entryWorkingSetCount(e);
      if (n === 0) continue;
      row.lastAt = Math.max(row.lastAt ?? 0, w.startedAt);
      if (wi < 0) continue;
      row.sets[wi] = row.sets[wi]! + n;
      row.total += n;
      row.volumeKg += entryVolume(e);
    }
  }
  return [...rows.values()];
}

export interface CrossWeek {
  start: Date;
  sessions: number;
  volumeKg: number;
  /** Moyenne des jours saisis ; null si moins de 3 jours saisis (semaine peu fiable). */
  kcal: number | null;
  protein: number | null;
  loggedDays: number;
  /** Poids lisse en fin de semaine (ou au dernier jour connu de la semaine en cours). */
  weight: number | null;
  /** Meilleur 1RM estime de la semaine sur le mouvement choisi. */
  e1rm: number | null;
}

/** Une ligne par semaine qui reunit l'entrainement, l'assiette et la balance. */
export function crossWeeks(
  workouts: Workout[],
  sante: SanteData,
  macros: Map<string, MacroTotals>,
  starts: Date[],
  exerciseId: string | null,
): CrossWeek[] {
  const rows: CrossWeek[] = starts.map((start) => ({
    start,
    sessions: 0,
    volumeKg: 0,
    kcal: null,
    protein: null,
    loggedDays: 0,
    weight: null,
    e1rm: null,
  }));
  for (const w of workouts) {
    const i = weekIndex(starts, w.startedAt);
    if (i < 0) continue;
    const r = rows[i]!;
    r.sessions += 1;
    r.volumeKg += workoutVolume(w);
    if (exerciseId)
      for (const e of w.entries)
        if (e.exerciseId === exerciseId && entryWorkingSetCount(e) > 0) r.e1rm = Math.max(r.e1rm ?? 0, entryBestE1rm(e));
  }
  const trend = new Map(weightSeries(sante, starts.length * 7 + 14).map((p) => [dayKey(p.date), p.trend]));
  for (const r of rows) {
    let kcal = 0;
    let protein = 0;
    for (let d = 0; d < 7; d++) {
      const m = macros.get(dayKey(addDays(r.start, d)));
      if (m && m.kcal > 0) {
        r.loggedDays += 1;
        kcal += m.kcal;
        protein += m.protein;
      }
      const t = trend.get(dayKey(addDays(r.start, d)));
      if (t !== undefined) r.weight = t;
    }
    if (r.loggedDays >= 3) {
      r.kcal = Math.round(kcal / r.loggedDays);
      r.protein = Math.round(protein / r.loggedDays);
    }
    r.volumeKg = Math.round(r.volumeKg);
  }
  return rows;
}
