/**
 * Creation d'un exercice.
 *
 * Vit dans son propre fichier parce que trois ecrans en ont besoin : la
 * bibliotheque, le selecteur d'exercices d'une routine, et le meme selecteur
 * pendant une seance. Le mouvement manquant se decouvre presque toujours au
 * pire moment (la machine est devant soi, la seance est lancee), et repartir
 * dans l'onglet Exercices pour le creer fait perdre le fil.
 *
 * La meme feuille sert a CORRIGER un exercice cree : un mouvement tape vite en
 * salle finit souvent avec une faute dans le nom ou rangé dans le mauvais
 * groupe, et le supprimer pour le recreer ferait perdre son historique. Les
 * seances et les routines pointent vers l'identifiant, pas vers le nom : tout
 * suit la correction sans rien reecrire.
 */

import { useEffect, useState } from 'react';
import type { Equipment, Exercise, MuscleGroup } from '@/types/domain';
import { MUSCLE_GROUP_LABELS, MUSCLE_GROUP_ORDER } from '@/data/seedExercises';
import { exerciseRepo } from '@/services/repositories';
import { Button, Sheet, cx } from '@/ui/primitives';
import { MuscleTile, muscleColor, withAlpha } from '@/ui/muscle';
import { STICKY_BUTTON } from '@/ui/editor';

/** Libelles du materiel (les valeurs stockees sont sans accent). */
const EQUIPMENT_LABEL: Record<Equipment, string> = {
  barre: 'Barre',
  halteres: 'Haltères',
  machine: 'Machine',
  poulie: 'Poulie',
  'poids du corps': 'Poids du corps',
  kettlebell: 'Kettlebell',
  autre: 'Autre',
} as Record<Equipment, string>;

const EQUIPMENTS: Equipment[] = [
  'barre',
  'halteres',
  'machine',
  'poulie',
  'poids du corps',
  'kettlebell',
  'autre',
];

export default function CreateExerciseSheet({
  open,
  onClose,
  onSaved,
  initialName = '',
  exercise,
}: {
  open: boolean;
  onClose: () => void;
  /** Recoit l'exercice cree ou corrige : l'appelant peut ainsi l'enchainer. */
  onSaved: (exercise: Exercise) => void;
  /** Pre-remplit le nom, pour reprendre une recherche restee sans resultat. */
  initialName?: string;
  /** Fourni, la feuille corrige cet exercice au lieu d'en creer un. */
  exercise?: Exercise;
}) {
  const [name, setName] = useState(initialName);
  const [group, setGroup] = useState<MuscleGroup>('pectoraux');
  const [equipment, setEquipment] = useState<Equipment>('barre');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (exercise) {
      setName(exercise.name);
      setGroup(exercise.muscleGroup);
      setEquipment(exercise.equipment);
    } else {
      setName(initialName);
      setNotes('');
    }
  }, [open, initialName, exercise]);

  const submit = async (): Promise<void> => {
    const trimmed = name.trim();
    if (trimmed === '') return;
    if (exercise) {
      // Relu en base plutot que pris dans la prop : la note a pu etre
      // enregistree a l'instant (sortie du champ), et l'ecraser avec la copie
      // d'avant serait une perte silencieuse.
      const current = (await exerciseRepo.get(exercise.id)) ?? exercise;
      const updated: Exercise = { ...current, name: trimmed, muscleGroup: group, equipment };
      await exerciseRepo.save(updated);
      onSaved(updated);
      return;
    }
    const trimmedNotes = notes.trim();
    const created = await exerciseRepo.create({
      name: trimmed,
      muscleGroup: group,
      equipment,
      defaultRestSec: 120,
      isCustom: true,
      // Champ optionnel : on ne stocke pas une chaine vide, sans quoi on ne
      // distingue plus « note effacee » de « jamais renseignee ».
      ...(trimmedNotes === '' ? {} : { notes: trimmedNotes }),
    });
    onSaved(created);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={exercise ? 'Modifier l’exercice' : 'Nouvel exercice'}
      footer={
        <Button full className={STICKY_BUTTON} disabled={name.trim() === ''} onClick={() => void submit()}>
          {exercise ? 'Enregistrer' : 'Créer l’exercice'}
        </Button>
      }
    >
      <div className="space-y-5 pb-2">
        {/* Nom et note dans une seule carte, comme a la creation de seance. */}
        <div className="card divide-y divide-line overflow-hidden transition-shadow focus-within:ring-2 focus-within:ring-accent">
          <input
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            placeholder="Nom (ex. Rowing Yates)"
            aria-label="Nom de l’exercice"
            className="w-full bg-transparent px-4 py-3.5 font-display text-[20px] font-extrabold tracking-[-0.4px] placeholder:text-ink-3 focus:outline-none"
          />
          {/* En correction, la note reste sur la fiche, qui l'edite deja : deux
              champs pour le meme texte finiraient par se contredire. */}
          {!exercise && (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.currentTarget.value)}
              rows={2}
              placeholder="Note : réglage, prise… (facultatif)"
              aria-label="Note"
              className="block w-full resize-none bg-transparent px-4 py-3 text-[15px] leading-relaxed text-ink-2 placeholder:text-ink-3 focus:outline-none"
            />
          )}
        </div>

        {/* Groupe : les tuiles de couleur, on reconnait avant de lire. */}
        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Groupe musculaire">
          {MUSCLE_GROUP_ORDER.map((g) => {
            const on = group === g;
            return (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setGroup(g)}
                className="pressable flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 transition-colors duration-200"
                style={{
                  backgroundColor: on ? withAlpha(muscleColor(g), 0.16) : undefined,
                  boxShadow: on ? `inset 0 0 0 2px ${muscleColor(g)}` : undefined,
                }}
              >
                <MuscleTile group={g} size={36} />
                <span className={cx('w-full truncate text-center text-[11px] font-semibold', on ? 'text-ink' : 'text-ink-2')}>
                  {MUSCLE_GROUP_LABELS[g]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Matériel">
          {EQUIPMENTS.map((e) => (
            <Chip key={e} active={equipment === e} onClick={() => setEquipment(e)}>
              {EQUIPMENT_LABEL[e] ?? e}
            </Chip>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'min-h-[38px] rounded-pill px-3.5 text-[13px] font-semibold transition-colors duration-200',
        active ? 'bg-accent text-white' : 'bg-alt text-ink-2',
      )}
    >
      {children}
    </button>
  );
}
