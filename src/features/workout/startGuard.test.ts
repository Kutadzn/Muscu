/**
 * Un double tap sur « Démarrer » ou « Lancer » ne part qu'UNE seance.
 *
 * Le depart attend la lecture des records avant d'ecrire : deux taps rapides
 * en lancaient deux, et la seconde ecrasait la premiere (autre identifiant,
 * autre heure de debut).
 */

import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { useWorkoutStore } from './workoutStore';

const store = () => useWorkoutStore.getState();

describe('lancement protege du double tap', () => {
  it('ignore un second départ tant que le premier n’a pas abouti', async () => {
    const ids = new Set<string>();
    const unsubscribe = useWorkoutStore.subscribe((s) => {
      if (s.workout) ids.add(s.workout.id);
    });
    await Promise.all([store().startEmpty(), store().startEmpty()]);
    unsubscribe();
    expect(ids.size).toBe(1);
    const id = store().workout?.id;

    // Un depart ulterieur, lui, reste possible : la garde ne bloque pas tout.
    await store().startEmpty();
    expect(store().workout?.id).not.toBe(id);
  });
});
