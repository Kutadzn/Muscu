import { ArrowDown, ArrowUp, History, MoreHorizontal, Plus, Trash2, Trophy } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { MuscleChip } from '../../components/MuscleChip'
import { MUSCLE_GROUP_INFO } from '../../domain/muscleGroups'
import { summarizeSets, type LastPerformance } from '../../domain/calc/lastPerformance'
import type { RecordBroken } from '../../domain/calc/records'
import { formatRelativeDay } from '../../domain/format'
import { formatRecordValue, recordLabel } from '../../domain/recordLabels'
import type { Exercise, SessionExercise, SetEntry } from '../../domain/types'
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
  const color = exercise ? MUSCLE_GROUP_INFO[exercise.muscleGroup].color : '#a1a1aa'

  // Numérotation : les séries d'échauffement s'affichent « É » et ne comptent pas.
  const labels = setLabels(entry.sets)

  return (
    <article className="overflow-hidden rounded-3xl bg-white shadow-sm dark:bg-zinc-900">
      {/* Bandeau de couleur du groupe musculaire */}
      <div className="h-1.5" style={{ backgroundColor: color }} />
      <div className="p-2.5">
        <header className="flex items-start gap-2 px-1">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg leading-tight font-black">{exercise?.name ?? 'Exercice supprimé'}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {exercise && <MuscleChip group={exercise.muscleGroup} />}
              {entry.target && (
                <span className="text-xs font-bold text-zinc-500">
                  Objectif {entry.target.sets} × {entry.target.repMin}
                  {entry.target.repMax !== entry.target.repMin && `-${entry.target.repMax}`}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Options de l'exercice"
            aria-expanded={menuOpen}
            className="grid size-10 place-items-center rounded-full text-zinc-500 active:bg-zinc-100 dark:active:bg-zinc-800"
          >
            <MoreHorizontal size={22} />
          </button>
        </header>

        {menuOpen && (
          <div className="mt-2 flex gap-2 px-1">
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
          <p className="mt-2 flex items-center gap-1.5 px-1 text-sm text-zinc-500 dark:text-zinc-400">
            <History size={15} className="shrink-0" />
            <span>
              Dernière fois : <strong className="text-zinc-700 dark:text-zinc-200">{summarizeSets(lastPerf.sets, kind)}</strong>{' '}
              <span className="text-xs">({formatRelativeDay(lastPerf.date)})</span>
            </span>
          </p>
        )}

        {broken.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5 px-1">
            {broken.map((r) => (
              <span
                key={r.type}
                className="animate-pop inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2.5 py-1 text-xs font-black text-white shadow-sm"
              >
                <Trophy size={13} /> {recordLabel(r.type, kind)} {formatRecordValue(r.type, kind, r.value)}
              </span>
            ))}
          </div>
        )}

        {/* En-têtes de colonnes */}
        <div className="mt-3 flex items-center gap-2 pr-1 text-[11px] font-bold tracking-wide text-zinc-400 uppercase">
          <span className="w-8 text-center">Série</span>
          {kind !== 'timed' && <span className="flex-1 text-center">{kind === 'bodyweight' ? 'Lest kg' : 'kg'}</span>}
          <span className="flex-1 text-center">{kind === 'timed' ? 'Secondes' : 'Reps'}</span>
          <span className="w-12" />
        </div>

        <div className="flex flex-col gap-1">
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

        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={props.onAddSet}
            className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-accent/10 font-bold text-accent active:bg-accent/20"
          >
            <Plus size={20} strokeWidth={3} /> Série
          </button>
          {entry.sets.length > 0 && (
            <button
              type="button"
              onClick={props.onRemoveLastSet}
              className="h-12 rounded-2xl px-4 text-sm font-semibold text-zinc-500 active:bg-zinc-100 dark:active:bg-zinc-800"
            >
              Retirer la dernière
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

/** Libellés des séries : [É, 1, 2, 3] pour un échauffement suivi de 3 séries de travail. */
function setLabels(sets: readonly SetEntry[]): string[] {
  const labels: string[] = []
  let n = 0
  for (const s of sets) {
    if (s.warmup) labels.push('É')
    else labels.push(String(++n))
  }
  return labels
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
      className={`flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-bold disabled:opacity-30 ${
        danger ? 'bg-rose-500/10 text-rose-500' : 'bg-zinc-100 dark:bg-zinc-800'
      }`}
    >
      {children}
      {label}
    </button>
  )
}
