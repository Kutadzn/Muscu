import { Check } from 'lucide-react'
import { Stepper } from '../../components/ui/Stepper'
import { roundToHalf } from '../../domain/format'
import type { ExerciseKind, SetEntry } from '../../domain/types'

interface SetRowProps {
  /** Libellé de la série : « 1 », « 2 »… ou « É » pour l'échauffement. */
  label: string
  set: SetEntry
  kind: ExerciseKind
  onChange: (patch: Partial<SetEntry>) => void
  onToggleDone: () => void
}

const roundInt = (n: number) => Math.round(n)

/**
 * Une ligne de série : [n°] [− kg +] [− reps +] [✓]
 * Taper sur le numéro bascule la série en échauffement (É) et inversement.
 */
export function SetRow({ label, set, kind, onChange, onToggleDone }: SetRowProps) {
  const showWeight = kind !== 'timed'
  return (
    <div
      className={`flex items-center gap-2 rounded-2xl py-1 pr-1 transition-colors ${
        set.done ? 'bg-success/15' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => onChange({ warmup: !set.warmup })}
        aria-label={set.warmup ? 'Série d’échauffement (taper pour en faire une série de travail)' : 'Marquer comme échauffement'}
        className={`grid h-12 w-8 shrink-0 place-items-center rounded-lg text-lg font-black ${
          set.warmup ? 'bg-amber-400/20 text-amber-500' : 'text-zinc-400'
        }`}
      >
        {label}
      </button>

      {showWeight && (
        <Stepper
          compact
          label={kind === 'bodyweight' ? 'Lest en kg' : 'Poids en kg'}
          value={set.weight}
          step={2.5}
          normalize={roundToHalf}
          onChange={(weight) => onChange({ weight })}
        />
      )}
      <Stepper
        compact
        label={kind === 'timed' ? 'Durée en secondes' : 'Répétitions'}
        value={set.reps}
        step={kind === 'timed' ? 5 : 1}
        normalize={roundInt}
        onChange={(reps) => onChange({ reps })}
      />

      <button
        type="button"
        onClick={onToggleDone}
        aria-label={set.done ? 'Annuler la validation' : 'Valider la série'}
        aria-pressed={set.done}
        className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition active:scale-90 ${
          set.done
            ? 'bg-success text-white shadow-md shadow-success/40'
            : 'bg-zinc-200 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500'
        }`}
      >
        <Check size={28} strokeWidth={3.5} />
      </button>
    </div>
  )
}
