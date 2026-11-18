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
      className={`flex items-center gap-2 rounded-[14px] py-1 pr-1 transition-colors duration-200 ${
        set.done ? 'bg-success/12' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => onChange({ warmup: !set.warmup })}
        aria-label={set.warmup ? 'Série d’échauffement (taper pour en faire une série de travail)' : 'Marquer comme échauffement'}
        className={`tabular grid h-11 w-8 shrink-0 place-items-center rounded-[10px] font-rounded text-headline ${
          set.warmup ? 'bg-gold/15 text-gold' : set.done ? 'text-success' : 'text-label-3'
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
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition-[transform,background-color,color] duration-150 active:scale-[0.94] ${
          set.done ? 'bg-success text-white' : 'fill text-label-3 active:bg-fill-2'
        }`}
      >
        <Check size={24} strokeWidth={3.2} aria-hidden />
      </button>
    </div>
  )
}
