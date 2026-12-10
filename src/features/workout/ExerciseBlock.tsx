/**
 * Bloc d'un exercice dans la seance en cours.
 *
 * Reprend la presentation de la capture : nom en accent avec ses deux boutons
 * a droite, note en bandeau surligne, tableau de series, bouton d'ajout.
 */

import { MuscleTile } from '@/ui/muscle';
import { Check, ChevronDown, Link2, MoreHorizontal, Repeat, StickyNote, TrendingUp } from 'lucide-react';
import type { Exercise, WorkoutEntry, WorkoutSet } from '@/types/domain';
import { cx } from '@/ui/primitives';
import { SupersetTag } from '@/ui/SupersetGroup';
import { RestBetweenSets } from '@/ui/RestBetweenSets';
import { DropGroup } from '@/ui/DropGroup';
import { setGroups, setNumbers } from '@/lib/dropset';
import { isToFailure } from '@/lib/setTypes';
import { EFFORT_LABEL, type EffortScale } from '@/lib/effort';
import { formatWeight } from '@/lib/metrics';
import { compareWithPrevious, sinceLabel, suggestNext, type Suggestion } from '@/lib/loadSuggestion';
import ExerciseNote from './ExerciseNote';
import SetRow from './SetRow';

interface ExerciseBlockProps {
  entry: WorkoutEntry;
  exercise: Exercise | undefined;
  /** Series de la derniere seance sur cet exercice, rang par rang. */
  previousSets: WorkoutSet[];
  /** Date de cette derniere seance, pour « depuis mardi ». */
  previousAt: number | null;
  showRpe: boolean;
  /** Echelle de la colonne d'effort : RPE ou RIR. */
  effortScale: EffortScale;
  /** Vrai si ce bloc est enchaine avec le precedent. */
  linkedToPrevious: boolean;
  /** Rang dans le superset (« A1 »), ou null hors superset. */
  supersetTag?: string | null;
  canLink: boolean;
  /** Ouvre la fiche du mouvement, depuis son nom. */
  onOpenDetail: () => void;
  onOpenMenu: () => void;
  onToggleSuperset: () => void;
  onAddSet: () => void;
  onChangeSet: (setId: string, patch: Partial<WorkoutSet>) => void;
  onOpenSetMenu: (setId: string) => void;
  onToggleSetDone: (setId: string) => void;
  onChangeNotes: (notes: string) => void;
  /** Bouton « Terminé » : clot l'exercice (et le replie) ou le rouvre. */
  onToggleDone: () => void;
  /** Fleche de l'en-tete : replie ou deplie les series. */
  onToggleCollapsed: () => void;
}

export default function ExerciseBlock({
  entry,
  exercise,
  previousSets,
  previousAt,
  showRpe,
  effortScale,
  linkedToPrevious,
  supersetTag = null,
  canLink,
  onOpenDetail,
  onOpenMenu,
  onToggleSuperset,
  onAddSet,
  onChangeSet,
  onOpenSetMenu,
  onToggleSetDone,
  onChangeNotes,
  onToggleDone,
  onToggleCollapsed,
}: ExerciseBlockProps) {
  const collapsed = entry.collapsed === true;
  const done = entry.done === true;
  const setsDone = entry.sets.filter((s) => s.done).length;

  // Ligne sous le nom : la charge a viser tant que rien n'est valide, puis
  // l'ecart avec la derniere fois des la premiere serie faite.
  const work = entry.sets.filter((s) => s.type !== 'echauffement');
  const suggestion =
    setsDone === 0
      ? suggestNext(previousSets, work.find((s) => s.reps !== null)?.reps ?? null, exercise?.equipment)
      : null;
  const pending = work.filter((s) => !s.done);
  const suggestionApplied =
    suggestion !== null &&
    pending.length > 0 &&
    pending.every((s) => s.weightKg === suggestion.weightKg && s.reps === suggestion.reps);
  const comparison = setsDone > 0 ? compareWithPrevious(entry.sets, previousSets) : null;

  const applySuggestion = (s: Suggestion) => {
    for (const set of pending) {
      onChangeSet(set.id, s.weightKg === null ? { reps: s.reps } : { weightKg: s.weightKg, reps: s.reps });
    }
  };

  return (
    <article
      data-entry-id={entry.id}
      className={cx(
        'scroll-mt-20 bg-white',
        // Le filet du superset n'est PAS dessine ici : c'est le conteneur du
        // groupe qui le trace, une seule fois, sinon il se rompt entre chaque
        // bloc et l'ensemble ne se lit plus comme une unite (cf. SessionPage).
        // Un exercice enchaine se serre contre le precedent, sans separateur.
        // `border-line` sans modificateur d'opacite : le jeton porte deja son
        // alpha, et un `/60` le REMPLACE au lieu de l'attenuer : le separateur
        // interne virait au noir a 60 %.
        linkedToPrevious ? 'border-t border-line pt-2' : 'pt-4',
        collapsed && 'pb-3',
      )}
    >
      <header className="flex items-center gap-2 px-3 pb-1">
        {/* Rang dans le superset. Ce que le coach ecrit « A1 », et ce qui dit
            d'un coup d'oeil a quel groupe cet exercice appartient. */}
        <SupersetTag tag={supersetTag} />
        {exercise && <MuscleTile group={exercise.muscleGroup} size={26} />}
        {/* Le nom OUVRE la fiche du mouvement. C'est le seul element de la
            ligne qui designe l'exercice lui-meme plutot que sa place dans la
            seance, et il est deja en couleur d'accent : il se lisait comme un
            lien sans en etre un. Sur un exercice supprime de la bibliotheque,
            il n'y a plus de fiche a montrer, donc plus de bouton. */}
        {exercise ? (
          <button
            type="button"
            onClick={onOpenDetail}
            className="min-w-0 flex-1 truncate text-left"
          >
            <h3 className="truncate font-display text-[17px] font-extrabold tracking-[-0.03em] text-accent">
              {exercise.name}
            </h3>
          </button>
        ) : (
          <h3 className="min-w-0 flex-1 truncate font-display text-[17px] font-extrabold tracking-[-0.03em] text-ink-3">
            Exercice supprimé
          </h3>
        )}

        {/* Replie, l'etat remplace les series : on voit d'un coup d'oeil ce
            qui reste a faire dans la seance. */}
        {collapsed && <EntryStatus done={done} setsDone={setsDone} total={entry.sets.length} />}

        {canLink && !collapsed && (
          <button
            type="button"
            onClick={onToggleSuperset}
            aria-label={linkedToPrevious ? 'Détacher du superset' : 'Lier en superset'}
            aria-pressed={linkedToPrevious}
            className={cx(
              'flex h-11 w-11 items-center justify-center rounded-lg transition-colors duration-200',
              linkedToPrevious ? 'bg-accent text-white' : 'bg-accent-soft text-accent',
            )}
          >
            <Link2 size={17} strokeWidth={2.4} />
          </button>
        )}

        {!collapsed && (
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Options de l’exercice"
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent-soft text-accent"
        >
          <MoreHorizontal size={18} strokeWidth={2.4} />
        </button>
        )}

        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Déplier l’exercice' : 'Replier l’exercice'}
          aria-expanded={!collapsed}
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-alt text-ink-2 active:bg-line-2"
        >
          <ChevronDown
            size={19}
            strokeWidth={2.6}
            className={cx('transition-transform duration-200', collapsed && '-rotate-90')}
          />
        </button>
      </header>

      {!collapsed && (
      <>
      {/* La pastille reste en place une fois appliquee (coche) : la faire
          disparaitre remontait les series sous le doigt. */}
      {suggestion && pending.length > 0 && (
        <div className="px-3 pb-1.5">
          <button
            type="button"
            onClick={() => applySuggestion(suggestion)}
            disabled={suggestionApplied}
            aria-pressed={suggestionApplied}
            className={cx(
              'pressable inline-flex min-h-[36px] items-center gap-1.5 rounded-pill px-3 text-[13px] font-bold',
              suggestionApplied ? 'bg-alt text-ink-3' : 'bg-accent-soft text-accent',
            )}
          >
            {suggestionApplied ? (
              <Check size={15} strokeWidth={2.8} aria-hidden />
            ) : suggestion.kind === 'up' ? (
              <TrendingUp size={15} strokeWidth={2.6} aria-hidden />
            ) : (
              <Repeat size={15} strokeWidth={2.6} aria-hidden />
            )}
            <span className="num">
              Viser{' '}
              {suggestion.weightKg === null
                ? `${suggestion.reps} reps`
                : `${formatWeight(suggestion.weightKg)} kg × ${suggestion.reps}`}
            </span>
          </button>
        </div>
      )}
      {comparison && previousAt !== null && (
        <ComparisonLine comparison={comparison} since={sinceLabel(previousAt)} />
      )}

      {/* Note attachee au MOUVEMENT, pas a cette seance : reglages de machine,
          repere de prise. En lecture seule ici, discrete, et distincte du
          bandeau surligne dessous qui porte la note du jour. Elle se modifie
          depuis la fiche de l'exercice, la ou elle a ete ecrite. */}
      {exercise?.notes && (
        <p className="mx-3 mb-1.5 flex items-start gap-1.5 text-[13px] leading-relaxed text-ink-2">
          <StickyNote size={14} strokeWidth={2.2} className="mt-0.5 shrink-0 text-ink-3" />
          <span className="min-w-0">{exercise.notes}</span>
        </p>
      )}

      {/* Note du jour en bandeau surligne, comme dans la capture. */}
      <ExerciseNote
        value={entry.notes}
        onChange={onChangeNotes}
        placeholder="Ta note sur cet exercice"
      />

      {/* En-tete de colonnes */}
      <div
        className="grid items-center gap-1.5 px-3 pb-1 pt-1.5"
        style={{
          gridTemplateColumns: showRpe
            ? '36px minmax(0,1fr) 58px 50px 44px 44px'
            : '36px minmax(0,1fr) 66px 58px 44px',
        }}
      >
        <ColumnHead>Série</ColumnHead>
        <ColumnHead>Précédent</ColumnHead>
        <ColumnHead>kg</ColumnHead>
        <ColumnHead>Reps</ColumnHead>
        {showRpe && <ColumnHead>{EFFORT_LABEL[effortScale]}</ColumnHead>}
        <ColumnHead className="text-right pr-2">✓</ColumnHead>
      </div>

      {/* Les series sont rendues par GROUPES, et non a plat.
          Un groupe vaut une serie : les paliers d'une degressive y tiennent
          ensemble, encadres, sans repos ni numero entre eux. Le repos ne se
          decide donc plus entre deux lignes mais entre deux groupes, ce qui le
          rend juste par construction. */}
      <div>
        {(() => {
          const numbers = setNumbers(entry.sets);
          const groups = setGroups(entry.sets);
          let index = -1;

          return groups.map((group, groupIndex) => {
            const previousGroup = groups[groupIndex - 1];
            const previousSet = previousGroup?.[previousGroup.length - 1];
            // On enchaine apres un echauffement : rien a recuperer d'une
            // montee en charge.
            const showRest = groupIndex > 0 && previousSet?.type !== 'echauffement';
            const isDrop = group.length > 1;
            const firstIndex = index + 1;

            const rows = group.map((set) => {
              index += 1;
              // Le « precedent » se compare a rang egal, en ignorant les
              // series d'echauffement des deux cotes pour ne pas decaler.
              const workingIndex = entry.sets
                .slice(0, index + 1)
                .filter((s) => s.type !== 'echauffement').length - 1;
              const previous =
                set.type === 'echauffement' ? null : previousSets[workingIndex] ?? null;

              return (
                <SetRow
                  key={set.id}
                  set={set}
                  index={index}
                  number={numbers[index] ?? null}
                  hideTypeLetter={isDrop}
                  previous={previous}
                  showRpe={showRpe}
                  effortScale={effortScale}
                  onChange={(patch) => onChangeSet(set.id, patch)}
                  onOpenMenu={() => onOpenSetMenu(set.id)}
                  onToggleDone={() => onToggleSetDone(set.id)}
                />
              );
            });

            return (
              <div key={group[0]?.id ?? firstIndex}>
                {showRest && <RestBetweenSets seconds={entry.restSec} />}
                {isDrop ? (
                  <DropGroup
                    count={group.length}
                    toFailure={group.some(isToFailure)}
                    // Les lignes de seance portent un fond blanc : sans quoi il
                    // masquerait la teinte du groupe.
                    bodyClassName="[&>div]:bg-transparent"
                  >
                    {rows}
                  </DropGroup>
                ) : (
                  rows
                )}
              </div>
            );
          });
        })()}
      </div>

      <div className="flex gap-2 px-3 pb-3 pt-2">
        <button
          type="button"
          onClick={onAddSet}
          className="pressable pressable-wide min-h-[44px] min-w-0 flex-1 rounded-xl bg-alt font-display text-[15px] font-bold text-ink-2 active:bg-line-2"
        >
          + Ajouter une série
        </button>
        <button
          type="button"
          onClick={onToggleDone}
          aria-pressed={done}
          className={cx(
            'pressable flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-4 font-display text-[15px] font-bold transition-colors duration-200',
            done
              ? 'bg-done text-white'
              : 'border border-done-border bg-done-soft text-done active:bg-done/25',
          )}
        >
          <Check size={17} strokeWidth={3} aria-hidden />
          Terminé
        </button>
      </div>
      </>
      )}
    </article>
  );
}

function ColumnHead({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={cx(
        'text-center text-[11px] font-bold uppercase tracking-wider text-ink-3',
        className,
      )}
    >
      {children}
    </p>
  );
}

/**
 * Etat d'un exercice replie. « Terminé » quand on l'a clos ; sinon ce qui en
 * est fait, en series, plutot qu'un simple « pas fini » qui ne dit pas ou on
 * en est.
 */
function EntryStatus({ done, setsDone, total }: { done: boolean; setsDone: number; total: number }) {
  if (done) {
    return (
      <span className="flex shrink-0 items-center gap-1 rounded-pill bg-done-soft px-2.5 py-1 text-[12px] font-bold text-done">
        <Check size={13} strokeWidth={3} aria-hidden />
        Terminé
      </span>
    );
  }
  return (
    <span className="num shrink-0 rounded-pill bg-alt px-2.5 py-1 text-[12px] font-bold text-ink-2">
      {setsDone === 0 ? 'À faire' : 'En cours'} · {setsDone}/{total}
    </span>
  );
}

/** « +2,5 kg depuis mardi », en vert quand on progresse. */
function ComparisonLine({
  comparison,
  since,
}: {
  comparison: NonNullable<ReturnType<typeof compareWithPrevious>>;
  since: string;
}) {
  const delta = comparison.kind === 'weight' ? comparison.deltaKg : comparison.deltaReps;
  const unit = comparison.kind === 'weight' ? ' kg' : comparison.deltaReps === 1 || comparison.deltaReps === -1 ? ' rep' : ' reps';
  const value =
    comparison.kind === 'weight' ? formatWeight(Math.abs(comparison.deltaKg)) : String(Math.abs(comparison.deltaReps));
  const text = delta === 0 ? `Comme ${since}` : `${delta > 0 ? '+' : '−'}${value}${unit} depuis ${since}`;
  return (
    <p className={cx('num px-3 pb-1.5 text-[13px] font-bold', delta > 0 ? 'text-done' : 'text-ink-3')}>{text}</p>
  );
}
