import { compareWithPrevious, sinceLabel, suggestNext } from './loadSuggestion';
import type { WorkoutSet } from '@/types/domain';

const set = (weightKg: number | null, reps: number | null, extra: Partial<WorkoutSet> = {}): WorkoutSet => ({
  id: Math.random().toString(36),
  type: 'normale',
  weightKg,
  reps,
  rpe: null,
  done: true,
  ...extra,
});

describe('suggestNext', () => {
  it('monte la charge quand la cible est tenue avec de la marge', () => {
    const prev = [set(60, 8, { rpe: 7 }), set(60, 8, { rpe: 8 }), set(60, 8, { rpe: 7 })];
    expect(suggestNext(prev, 8, 'machine')).toEqual({ weightKg: 62.5, reps: 8, kind: 'up' });
  });

  it('garde la charge quand une serie a manque la cible', () => {
    const prev = [set(60, 8), set(60, 7), set(60, 6)];
    expect(suggestNext(prev, 8, 'machine')).toEqual({ weightKg: 60, reps: 8, kind: 'same' });
  });

  it('recule quand la serie a ete payee trop cher', () => {
    const prev = [set(60, 8, { rpe: 8 }), set(60, 8, { rpe: 10 })];
    expect(suggestNext(prev, 8, 'machine')).toEqual({ weightKg: 57.5, reps: 8, kind: 'same' });
  });

  it('reprend les reps de la derniere fois sans cible prevue', () => {
    expect(suggestNext([set(20, 12), set(20, 10)], null, 'halteres')).toEqual({
      weightKg: 20,
      reps: 10,
      kind: 'same',
    });
  });

  it('ignore les echauffements', () => {
    const prev = [set(40, 10, { type: 'echauffement' }), set(80, 5, { rpe: 7 }), set(80, 5, { rpe: 7 })];
    expect(suggestNext(prev, 5, 'machine')).toEqual({ weightKg: 82.5, reps: 5, kind: 'up' });
  });

  it('progresse en repetitions au poids du corps', () => {
    expect(suggestNext([set(null, 10), set(null, 12)], null, 'poids du corps')).toEqual({
      weightKg: null,
      reps: 13,
      kind: 'up',
    });
  });

  it('ne suggere rien sans historique', () => {
    expect(suggestNext([], 8, 'barre')).toBeNull();
    expect(suggestNext([set(60, null)], 8, 'barre')).toBeNull();
  });
});

describe('compareWithPrevious', () => {
  it('compare la meilleure charge validee', () => {
    expect(compareWithPrevious([set(62.5, 8)], [set(60, 8)])).toEqual({ kind: 'weight', deltaKg: 2.5 });
  });

  it('compare les reps a charge egale', () => {
    expect(compareWithPrevious([set(60, 10)], [set(60, 8)])).toEqual({ kind: 'reps', deltaReps: 2 });
  });

  it('ignore les series non validees', () => {
    expect(compareWithPrevious([set(100, 5, { done: false })], [set(60, 8)])).toBeNull();
  });
});

describe('sinceLabel', () => {
  const now = new Date(2026, 11, 10, 18).getTime();
  it('donne le jour de la semaine dans les 6 derniers jours', () => {
    expect(sinceLabel(new Date(2026, 11, 8, 18).getTime(), now)).toBe('mardi');
  });
  it('dit hier et tout à l’heure', () => {
    expect(sinceLabel(new Date(2026, 11, 9, 20).getTime(), now)).toBe('hier');
    expect(sinceLabel(new Date(2026, 11, 10, 9).getTime(), now)).toBe('tout à l’heure');
  });
  it('donne la date au-dela', () => {
    expect(sinceLabel(new Date(2026, 10, 20, 18).getTime(), now)).toMatch(/^le 20 nov/);
  });
});
