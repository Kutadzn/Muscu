import { ArrowDown, ArrowUp, History, MoreHorizontal, Plus, Trash2, Trophy } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { MuscleTile } from '../../components/MuscleChip'
import { MUSCLE_GROUP_INFO } from '../../domain/muscleGroups'
import { summarizeSets, type LastPerformance } from '../../domain/calc/lastPerformance'
import type { RecordBroken } from '../../domain/calc/records'
import { formatRelativeDay } from '../../domain/format'
import { formatRecordValue, recordLabel } from '../../domain/recordLabels'
import type { Exercise, SessionExercise, SetEntry } from '../../domain/types'
import { setLabels } from './setLabels'
import { SetRow } from './SetRow'

export interface ExerciseCardProps {
  entry: SessionExercise
  exercise: Exercise | undefined
  lastPerf?: LastPerformance | null
  /** Records battus sur cet exercice pendant cette séance. */
  broken: readonly RecordBroken[]
  onChangeSet: (index: number, patch: Partial<SetEntry>) => void
  onToggleDone: (index: number) => void
  onAddSet: () => void
  onRemoveLastSet: () => void
  onRemove: () => void
  onMove?: (direction: -1 | 1) => void
  canMoveUp?: boolean
  canMoveDown?: boolean
}

/** Carte d'un exercice dans une séance, avec ses séries. */
export function ExerciseCard(props: ExerciseCardProps) {
  const { entry, exercise, lastPerf, broken } = props
  const [menuOpen, setMenuOpen] = useState(false)
  const kind = exercise?.kind ?? 'weighted'

  // Numérotation : les séries d'échauffement s'affichent « É » et ne comptent pas.
  const labels = setLabels(entry.sets)

  return (
    <article className="surface overflow-hidden rounded-[22px]">
      <div className="p-3 pt-4">
        <header className="flex items-start gap-3 px-1">
          {exercise && <MuscleTile group={exercise.muscleGroup} />}
          <div className="min-w-0 flex-1">
            <h2 className="text-title-3 text-balance">{exercise?.name ?? 'Exercice supprimé'}</h2>
            <p className="mt-0.5 text-footnote text-label-2">
              {exercise && MUSCLE_GROUP_INFO[exercise.muscleGroup].label}
              {entry.target && (
                <span className="tabular">
                  {exercise && ' · '}Objectif {entry.target.sets} × {entry.target.repMin}
                  {entry.target.repMax !== entry.target.repMin && `–${entry.target.repMax}`}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Options de l'exercice"
            aria-expanded={menuOpen}
            className="fill -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-accent transition-colors active:bg-fill-2"
          >
            <MoreHorizontal size={20} strokeWidth={2.4} />
          </button>
        </header>

        {menuOpen && (
          <div className="animate-pop mt-3 flex flex-wrap gap-2 px-1">
            {props.onMove && (
              <>
                <MenuButton disabled={!props.canMoveUp} onClick={() => props.onMove?.(-1)} label="Monter">
                  <ArrowUp size={18} />
                </MenuButton>
                <MenuButton disabled={!props.canMoveDown} onClick={() => props.onMove?.(1)} label="Descendre">
                  <ArrowDown size={18} />
                </MenuButton>
              </>
            )}
            <MenuButton onClick={props.onRemove} label="Retirer" danger>
              <Trash2 size={18} />
            </MenuButton>
          </div>
        )}

        {lastPerf && (
          <p className="mt-3 flex items-center gap-1.5 px-1 text-subhead text-label-2">
            <History size={15} className="shrink-0" aria-hidden />
            <span>
              Dernière fois : <strong className="text-label">{summarizeSets(lastPerf.sets, kind)}</strong>{' '}
              <span className="text-footnote text-label-3">{formatRelativeDay(lastPerf.date)}</span>
            </span>
          </p>
        )}

        {broken.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5 px-1">
            {broken.map((r) => (
              <span
                key={r.type}
                className="animate-pop tabular inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-caption font-semibold text-white"
              >
                <Trophy size={13} /> {recordLabel(r.type, kind)} {formatRecordValue(r.type, kind, r.value)}
              </span>
            ))}
          </div>
        )}

        {/* En-têtes de colonnes */}
        <div className="mt-4 mb-1 flex items-center gap-2 pr-1 text-caption text-label-2" aria-hidden>
          <span className="w-8 text-center">Série</span>
          {kind !== 'timed' && <span className="flex-1 text-center">{kind === 'bodyweight' ? 'Lest kg' : 'kg'}</span>}
          <span className="flex-1 text-center">{kind === 'timed' ? 'Secondes' : 'Reps'}</span>
          <span className="w-12" />
        </div>

        <div className="flex flex-col gap-1.5">
          {entry.sets.map((set, i) => (
            <SetRow
              key={i}
              label={labels[i] ?? ''}
              set={set}
              kind={kind}
              onChange={(patch) => props.onChangeSet(i, patch)}
              onToggleDone={() => props.onToggleDone(i)}
            />
          ))}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={props.onAddSet}
            className="fill flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-headline text-accent transition-[transform,background-color] duration-150 active:scale-[0.97] active:bg-fill-2"
          >
            <Plus size={19} strokeWidth={2.6} aria-hidden /> Ajouter une série
          </button>
          {entry.sets.length > 0 && (
            <button
              type="button"
              onClick={props.onRemoveLastSet}
              className="h-11 rounded-full px-4 text-subhead text-label-2 transition-colors active:bg-fill"
            >
              Retirer
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

function MenuButton({
  children,
  label,
  onClick,
  disabled = false,
  danger = false,
}: {
  children: ReactNode
  label: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex h-9 items-center gap-1.5 rounded-full px-3.5 text-subhead font-semibold transition-[transform,background-color] duration-150 active:scale-[0.97] disabled:opacity-30 ${
        danger ? 'bg-danger/12 text-danger' : 'fill text-accent'
      }`}
    >
      {children}
      {label}
    </button>
  )
}
