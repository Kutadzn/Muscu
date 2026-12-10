import { buildHistoryCsv } from '@/lib/exports';
import { datedFilename, downloadTextFile } from '@/lib/download';
import { dailyMacros } from './derive';
import type { DashData } from './types';

/** Champ CSV : point-virgule (Excel en francais), guillemets si besoin. */
const cell = (v: string | number | null | undefined) => {
  const s = v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : v;
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: Array<Array<string | number | null | undefined>>) =>
  '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n');

/** Toutes les series de toutes les seances : le meme fichier que l'export de l'app. */
export function exportWorkouts(d: DashData) {
  const ex = new Map(d.muscu.exercises.map((e) => [e.id, e]));
  downloadTextFile(buildHistoryCsv(d.muscu.workouts, ex), datedFilename('muscu-seances'));
}

/** Une ligne par jour saisi : calories et macros. */
export function exportMeals(d: DashData) {
  const days = [...dailyMacros(d.sante)].sort(([a], [b]) => a.localeCompare(b));
  downloadTextFile(
    csv([
      ['Date', 'Calories (kcal)', 'Protéines (g)', 'Glucides (g)', 'Lipides (g)'],
      ...days.map(([date, m]) => [date, Math.round(m.kcal), Math.round(m.protein), Math.round(m.carbs), Math.round(m.fat)]),
    ]),
    datedFilename('sante-repas-par-jour'),
  );
}

export function exportWeights(d: DashData) {
  downloadTextFile(
    csv([['Date', 'Poids (kg)'], ...d.sante.weights.map((w) => [w.date, w.kg])]),
    datedFilename('sante-pesees'),
  );
}
