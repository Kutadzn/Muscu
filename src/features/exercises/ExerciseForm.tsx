import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { input, label, withAlpha } from '../../components/ui/styles'
import type { ExerciseInput } from '../../data/exercisesRepo'
import { EXERCISE_KIND_LABEL, MUSCLE_GROUP_INFO, MUSCLE_GROUPS } from '../../domain/muscleGroups'
import type { ExerciseKind } from '../../domain/types'

interface ExerciseFormProps {
  initial?: ExerciseInput
  submitLabel: string
  onSubmit: (value: ExerciseInput) => void
}

const KINDS: readonly ExerciseKind[] = ['weighted', 'bodyweight', 'timed']

/** Formulaire de création / modification d'un exercice. */
export function ExerciseForm({ initial, submitLabel, onSubmit }: ExerciseFormProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [muscleGroup, setMuscleGroup] = useState(initial?.muscleGroup ?? 'pecs')
  const [kind, setKind] = useState<ExerciseKind>(initial?.kind ?? 'weighted')

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (name.trim()) onSubmit({ name, muscleGroup, kind })
      }}
    >
      <div>
        <label className={label} htmlFor="exercise-name">
          Nom
        </label>
        <input
          id="exercise-name"
          className={input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex. Développé décliné"
          autoFocus
        />
      </div>

      <div>
        <span className={label}>Groupe musculaire</span>
        <div className="flex flex-wrap gap-2">
          {MUSCLE_GROUPS.map((g) => {
            const { color, label: groupLabel } = MUSCLE_GROUP_INFO[g]
            const selected = g === muscleGroup
            return (
              <button
                key={g}
                type="button"
                onClick={() => setMuscleGroup(g)}
                className="h-10 rounded-full border-2 px-4 font-bold transition"
                style={{
                  borderColor: color,
                  backgroundColor: selected ? color : withAlpha(color, 0.1),
                  color: selected ? 'white' : color,
                }}
              >
                {groupLabel}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <span className={label}>Type</span>
        <div className="grid grid-cols-3 gap-2">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`h-12 rounded-2xl px-2 text-sm font-bold transition ${
                k === kind ? 'bg-accent text-white' : 'bg-zinc-100 dark:bg-zinc-800'
              }`}
            >
              {EXERCISE_KIND_LABEL[k]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-zinc-500">
          {kind === 'bodyweight' && 'Le champ « poids » servira au lest (0 = sans lest).'}
          {kind === 'timed' && 'Le champ « reps » servira à noter des secondes.'}
          {kind === 'weighted' && 'Poids en kg × répétitions.'}
        </p>
      </div>

      <Button type="submit" size="lg" block disabled={!name.trim()}>
        {submitLabel}
      </Button>
    </form>
  )
}
