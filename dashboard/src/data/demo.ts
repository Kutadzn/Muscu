/**
 * Donnees de DEMONSTRATION, au format exact de la sauvegarde de l'app.
 *
 * Elles ne servent qu'en developpement (ou avec `?demo`) : sans compte, on
 * voit quand meme le tableau de bord tourner sur des donnees credibles, et
 * par le meme chemin de calcul que les vraies.
 */
import { SEED_EXERCISES } from '@/data/seedExercises';
import type { Exercise, Routine, RoutineItem, Workout, WorkoutEntry, WorkoutSet } from '@/types/domain';
import type { Meal, WeightEntry } from '@nutrition/types';
import type { DashData } from './types';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const DAY = 86_400_000;
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const key = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const slug = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

/** Le split du programme de demonstration, avec la charge de depart de chaque mouvement. */
const SPLIT: Array<{ name: string; moves: Array<[string, number, number]> }> = [
  {
    name: 'Pecs – Biceps – Épaules',
    moves: [
      ['Développé couché', 80, 6],
      ['Développé incliné haltères', 28, 10],
      ['Développé militaire', 50, 8],
      ['Élévations latérales', 10, 15],
      ['Curl barre', 35, 10],
      ['Curl marteau', 16, 12],
    ],
  },
  {
    name: 'Dos – Triceps',
    moves: [
      ['Tractions pronation', 10, 8],
      ['Rowing barre', 70, 8],
      ['Tirage horizontal', 60, 12],
      ['Face pull', 20, 15],
      ['Barre au front', 30, 10],
      ['Extension corde', 25, 12],
    ],
  },
  {
    name: 'Jambes',
    moves: [
      ['Squat barre', 105, 5],
      ['Presse à cuisses', 180, 10],
      ['Soulevé de terre jambes tendues', 80, 8],
      ['Leg curl assis', 45, 12],
      ['Mollets debout', 70, 15],
    ],
  },
];

export function demoData(now: Date = new Date()): DashData {
  const rand = seeded(42);
  const today = dayStart(now);
  const t0 = new Date(today.getFullYear() - 1, 9, 1).getTime();

  const exercises: Exercise[] = SEED_EXERCISES.map((s) => ({
    id: slug(s.name),
    name: s.name,
    muscleGroup: s.muscleGroup,
    equipment: s.equipment,
    defaultRestSec: s.defaultRestSec,
    isCustom: false,
    defaultBarWeightKg: s.defaultBarWeightKg,
    createdAt: t0,
  }));

  const routines: Routine[] = SPLIT.map((r, ri) => ({
    id: `routine-${ri + 1}`,
    name: r.name,
    description: ri === 2 ? 'Gainage entre les séries de squat.' : undefined,
    folderId: 'folder-1',
    order: ri,
    createdAt: t0,
    updatedAt: t0,
    lastPerformedAt: null,
    items: r.moves.map(([name, kg, reps], i): RoutineItem => ({
      id: `r${ri}-i${i}`,
      exerciseId: slug(name),
      restSec: i === 0 ? 180 : 90,
      supersetGroup: null,
      notes: '',
      order: i,
      sets: Array.from({ length: i === 0 ? 4 : 3 }, (_, k) => ({
        id: `r${ri}-i${i}-s${k}`,
        type: 'normale' as const,
        targetWeightKg: kg,
        targetReps: reps,
        targetRpe: i === 0 ? 8 : null,
      })),
    })),
  }));

  // Environ 3,5 seances par semaine depuis un an, en tournant sur le split.
  const workouts: Workout[] = [];
  const start = new Date(today.getFullYear(), 0, 1);
  let turn = 0;
  const pattern = [0.95, 0.1, 0.9, 0.15, 0.85, 0.45, 0.05];
  for (let d = start; d < today; d = addDays(d, 1)) {
    const dow = (d.getDay() + 6) % 7;
    if (rand() > (pattern[dow] ?? 0)) continue;
    const split = SPLIT[turn % SPLIT.length]!;
    const routine = routines[turn % SPLIT.length]!;
    turn++;
    const progress = (d.getTime() - start.getTime()) / (365 * DAY);
    const startedAt = d.getTime() + (17 + Math.floor(rand() * 3)) * 3_600_000;
    const entries: WorkoutEntry[] = split.moves.map(([name, kg, reps], i) => {
      const load = Math.round((kg * (1 + progress * 0.14) + (rand() - 0.5) * kg * 0.04) / 2.5) * 2.5;
      const sets: WorkoutSet[] = Array.from({ length: i === 0 ? 4 : 3 }, (_, k) => ({
        id: `${startedAt}-${i}-${k}`,
        type: 'normale',
        weightKg: load,
        reps: Math.max(3, reps + Math.round((rand() - 0.6) * 3) - (k === 3 ? 1 : 0)),
        rpe: i === 0 ? 7 + Math.round(rand() * 2) : null,
        done: true,
        completedAt: startedAt + (i * 4 + k) * 150_000,
      }));
      return {
        id: `${startedAt}-e${i}`,
        exerciseId: slug(name),
        sets,
        notes: '',
        restSec: 120,
        supersetGroup: null,
        order: i,
        done: true,
      };
    });
    const durationSec = (52 + Math.floor(rand() * 22)) * 60;
    workouts.push({
      id: `w-${startedAt}`,
      name: split.name,
      routineId: routine.id,
      startedAt,
      endedAt: startedAt + durationSec * 1000,
      durationSec,
      entries,
      notes: '',
    });
    routine.lastPerformedAt = startedAt;
  }

  // Les records du jour : marques sur la serie qui les bat, comme le fait l'app.
  const best = new Map<string, number>();
  for (const w of workouts) {
    for (const e of w.entries) {
      for (const s of e.sets) {
        const v = (s.weightKg ?? 0) * (1 + (s.reps ?? 0) / 30);
        if (v > (best.get(e.exerciseId) ?? 0) * 1.0001) {
          if (best.has(e.exerciseId)) s.prKinds = ['e1rm'];
          best.set(e.exerciseId, v);
        }
      }
    }
  }

  // 120 jours de pesees, une sur cinq oubliee, en seche lente.
  const weights: WeightEntry[] = [];
  for (let i = 119; i >= 0; i--) {
    if (rand() < 0.2) continue;
    const d = addDays(today, -i);
    const kg = 83.4 - (119 - i) * 0.024 + (rand() - 0.5) * 1.1;
    weights.push({ id: `p-${key(d)}`, date: key(d), kg: Math.round(kg * 10) / 10 });
  }

  // 90 jours de repas, saisis en estimation pour ne pas dependre du catalogue.
  const meals: Meal[] = [];
  const slots = ['petit-dej', 'dejeuner', 'diner', 'collation'] as const;
  for (let i = 89; i >= 0; i--) {
    if (rand() < 0.08) continue;
    const d = addDays(today, -i);
    const total = 2280 + (rand() - 0.5) * 420;
    const share = [0.22, 0.34, 0.32, 0.12];
    slots.forEach((slot, si) => {
      if (i === 0 && si >= 2) return; // aujourd'hui : la journee n'est pas finie
      const kcal = Math.round(total * share[si]!);
      meals.push({
        id: `m-${key(d)}-${slot}`,
        date: key(d),
        slot,
        createdAt: d.getTime(),
        items: [
          {
            foodId: '__estimate__',
            grams: 0,
            cooked: false,
            estimate: {
              kcal,
              protein: Math.round((kcal * 0.3) / 4),
              carbs: Math.round((kcal * 0.45) / 4),
              fat: Math.round((kcal * 0.25) / 9),
            },
          },
        ],
      });
    });
  }

  return {
    muscu: {
      workouts,
      routines,
      folders: [{ id: 'folder-1', name: 'Split 3 jours', order: 0, createdAt: t0 }],
      exercises,
      settings: { weeklyGoal: 4 } as DashData['muscu']['settings'],
    },
    sante: {
      profile: {
        id: 'me',
        sex: 'M',
        ageYears: 29,
        heightCm: 181,
        weightKg: 80.5,
        activity: 'moderate',
        targetKcal: 2300,
        targetProteinG: 175,
        targetFatG: 70,
        targetCarbsG: 240,
        goalWeightKg: 78,
        proteinPerKg: 2.2,
        fatPerKg: 0.9,
        updatedAt: t0,
      },
      meals,
      foods: [],
      weights,
      measurements: [],
    },
    seen: { muscu: new Date(t0).toISOString(), sante: new Date(t0).toISOString() },
    muscuSchema: 4,
    loadedAt: Date.now(),
    demo: true,
  };
}
