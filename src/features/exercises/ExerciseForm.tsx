import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Segmented } from '../../components/ui/Segmented'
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
                className="h-9 rounded-full px-4 text-subhead font-semibold transition-[transform,background-color,color] duration-150 active:scale-[0.96]"
                aria-pressed={selected}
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
        <Segmented
          label="Type d'exercice"
          value={kind}
          options={KINDS.map((k) => ({ value: k, label: EXERCISE_KIND_LABEL[k] }))}
          onChange={setKind}
        />
        <p className="mt-2 px-1 text-footnote text-label-2">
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
