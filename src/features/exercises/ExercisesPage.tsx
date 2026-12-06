/** Bibliotheque d'exercices, triee par groupe musculaire. */

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Plus, Search } from 'lucide-react';
import type { Exercise } from '@/types/domain';
import { MUSCLE_GROUP_LABELS, MUSCLE_GROUP_ORDER } from '@/data/seedExercises';
import { MuscleTile } from '@/ui/muscle';
import { exerciseRepo } from '@/services/repositories';
import { guideKey } from '@/types/guide';
import type { GymBrand } from '@/types/gym';
import { GYM_LABELS } from '@/types/gym';
import { gymAlias, gymPresence } from '@/data/gymCatalog';
import { settingsRepo } from '@/services/repositories';
import { Button, EmptyState, PageTitle } from '@/ui/primitives';
import { useHistoryState } from '@/ui/useHistoryState';
import CreateExerciseSheet from './CreateExerciseSheet';

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  // Conservee au retour arriere : sans elle, la position de defilement serait
  // restauree sur une liste redevenue complete, donc au mauvais endroit.
  const [query, setQuery] = useHistoryState('recherche', '');
  const [creating, setCreating] = useState(false);
  const [gym, setGym] = useState<GymBrand | null>(null);

  const reload = (): void => {
    void exerciseRepo.all().then(setExercises);
  };
  useEffect(reload, []);
  useEffect(() => {
    void settingsRepo.get().then((s) => setGym(s.gym ?? null));
  }, []);

  const grouped = useMemo(() => {
    const needle = normalize(query);
    const matching = exercises.filter(
      (e) => needle === '' || normalize(e.name).includes(needle),
    );
    return MUSCLE_GROUP_ORDER.map((group) => ({
      group,
      items: matching.filter((e) => e.muscleGroup === group),
    })).filter((section) => section.items.length > 0);
  }, [exercises, query]);

  return (
    <div className="pb-6">
      <PageTitle sub={`${exercises.length} mouvements dans ta bibliothèque`}>Exercices</PageTitle>

      {/* Epinglee en haut du conteneur de defilement : la bibliotheque est
          longue, et chercher un mouvement ne doit jamais obliger a remonter. */}
      <div
        className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-white/95 px-4 py-2 backdrop-blur"
      >
        <div className="relative flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            placeholder="Rechercher"
            aria-label="Rechercher un exercice"
            className="w-full rounded-xl bg-alt py-3 pl-10 pr-3 text-[16px] focus:bg-accent-soft focus:outline-none"
          />
        </div>
        <Button onClick={() => setCreating(true)} className="px-4">
          <Plus size={18} strokeWidth={2.5} />
        </Button>
      </div>

      {grouped.length === 0 ? (
        <EmptyState title="Aucun exercice trouvé">
          Tu peux créer le mouvement manquant avec le bouton en haut à droite.
        </EmptyState>
      ) : (
        /* Une carte par groupe musculaire, comme l'ancien Muscu : tuile de
           couleur, nom du groupe et nombre de mouvements en tete. */
        <div className="mt-4 space-y-4 px-4">
          {grouped.map(({ group, items }) => (
            <section key={group} className="card overflow-hidden">
              <h2 className="flex items-center gap-3 px-4 pb-2 pt-3">
                <MuscleTile group={group} size={28} />
                <span className="flex-1 font-display text-[16px] font-extrabold">{MUSCLE_GROUP_LABELS[group]}</span>
                <span className="num text-[14px] font-bold text-ink-3">{items.length}</span>
              </h2>
              <ul className="divide-y divide-line">
                {items.map((exercise) => {
                  const key = guideKey(exercise.name);
                  // Pastille affichee seulement sur un 'present' confirme. Un
                  // 'inconnu' n'affiche rien : le releve est partiel, et
                  // l'absence d'information ne se presente pas comme un fait.
                  const confirme = gym !== null && gymPresence(key, gym) === 'present';
                  const alias = gym !== null ? gymAlias(key, gym) : undefined;
                  return (
                    <li key={exercise.id}>
                      <Link
                        to={`/exercices/${exercise.id}`}
                        className="pressable pressable-wide flex min-h-[52px] items-center gap-3 px-4 py-2.5"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[16px] font-semibold">{exercise.name}</span>
                          {alias !== undefined && (
                            <span className="block truncate text-[12px] text-ink-3">{alias}</span>
                          )}
                        </span>
                        {confirme && gym !== null ? (
                          <span
                            title={`Confirmé disponible chez ${GYM_LABELS[gym]}`}
                            className="shrink-0 rounded-pill bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent"
                          >
                            {GYM_LABELS[gym]}
                          </span>
                        ) : (
                          <span className="shrink-0 text-[13px] text-ink-3">{EQUIPMENT_LABEL[exercise.equipment] ?? exercise.equipment}</span>
                        )}
                        <ChevronRight size={18} className="shrink-0 text-ink-3" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <CreateExerciseSheet
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={() => {
          setCreating(false);
          reload();
        }}
      />
    </div>
  );
}

/** Materiel lisible (les valeurs stockees sont sans accent ni majuscule). */
const EQUIPMENT_LABEL: Record<string, string> = {
  barre: 'Barre',
  halteres: 'Haltères',
  machine: 'Machine',
  poulie: 'Poulie',
  'poids du corps': 'Poids du corps',
  kettlebell: 'Kettlebell',
  autre: 'Autre',
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}
