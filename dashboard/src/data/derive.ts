/**
 * Des donnees brutes aux chiffres affiches. Les calculs viennent de l'app
 * (memes definitions du volume, des records, de la tendance du poids) : le
 * tableau de bord et le telephone ne peuvent pas se contredire.
 */
import { recentRecords, weeklyStats } from '@/lib/analytics';
import { workoutVolume, workoutWorkingSetCount } from '@/lib/metrics';
import { rebuildRecords } from '@/lib/records';
import { daysTrainedThisWeek, startOfWeek } from '@/lib/weekly';
import type { Exercise, Workout } from '@/types/domain';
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
