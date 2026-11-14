import { Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { MuscleDot } from '../../components/MuscleChip'
import { BottomSheet } from '../../components/ui/BottomSheet'
import { input, withAlpha } from '../../components/ui/styles'
import { addExercise } from '../../data/exercisesRepo'
import { MUSCLE_GROUP_INFO, MUSCLE_GROUPS } from '../../domain/muscleGroups'
import type { MuscleGroup } from '../../domain/types'
import { useExercises } from '../../hooks/useData'
import { ExerciseForm } from './ExerciseForm'

interface ExercisePickerProps {
  open: boolean
  onClose: () => void
  onPick: (exerciseId: number) => void
}

/** Compare sans tenir compte des accents ni des majuscules (« ecarte » trouve « Écarté »). */
function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/** Panneau de choix d'un exercice : recherche, filtre par groupe, création rapide. */
export function ExercisePicker({ open, onClose, onPick }: ExercisePickerProps) {
  const exercises = useExercises()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<MuscleGroup | null>(null)
  const [creating, setCreating] = useState(false)

  const grouped = useMemo(() => {
    const q = normalize(query.trim())
    const visible = (exercises ?? [])
      .filter((e) => !e.archived)
      .filter((e) => group === null || e.muscleGroup === group)
      .filter((e) => q === '' || normalize(e.name).includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
    return MUSCLE_GROUPS.map((g) => ({ group: g, items: visible.filter((e) => e.muscleGroup === g) })).filter(
      (section) => section.items.length > 0,
    )
  }, [exercises, query, group])

  const close = () => {
    setQuery('')
    setCreating(false)
    onClose()
  }

  const pick = (id: number) => {
    onPick(id)
    close()
  }

  if (creating) {
    return (
      <BottomSheet open={open} onClose={close} title="Nouvel exercice">
        <ExerciseForm
          initial={{ name: query, muscleGroup: group ?? 'pecs', kind: 'weighted' }}
          submitLabel="Créer et ajouter"
          onSubmit={async (value) => pick(await addExercise(value))}
        />
      </BottomSheet>
    )
  }

  return (
    <BottomSheet open={open} onClose={close} title="Ajouter un exercice" tall>
      <div className="sticky top-0 z-10 -mx-5 bg-[var(--lg-fill-strong)] px-5 pb-3 backdrop-blur-xl">
        <div className="relative">
          <Search size={20} className="absolute top-3.5 left-4 text-zinc-400" />
          <input
            className={`${input} pl-12`}
            placeholder="Rechercher…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1">
          <FilterChip label="Tous" active={group === null} color="#557f63" onClick={() => setGroup(null)} />
          {MUSCLE_GROUPS.map((g) => (
            <FilterChip
              key={g}
              label={MUSCLE_GROUP_INFO[g].label}
              color={MUSCLE_GROUP_INFO[g].color}
              active={group === g}
              onClick={() => setGroup(group === g ? null : g)}
            />
          ))}
        </div>
      </div>

      {grouped.map((section) => (
        <section key={section.group} className="mb-4">
          <h3 className="mb-1 flex items-center gap-2 text-sm font-black uppercase" style={{ color: MUSCLE_GROUP_INFO[section.group].color }}>
            <MuscleDot group={section.group} />
            {MUSCLE_GROUP_INFO[section.group].label}
          </h3>
          <ul>
            {section.items.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => pick(e.id)}
                  className="flex h-13 w-full items-center rounded-xl px-2 text-left text-lg font-semibold active:bg-white/50 dark:active:bg-white/10"
                >
                  {e.name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {grouped.length === 0 && <p className="py-6 text-center text-zinc-500">Aucun exercice trouvé.</p>}

      <button
        type="button"
        onClick={() => setCreating(true)}
        className="mt-2 flex h-14 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-300 font-bold text-zinc-500 dark:border-zinc-700"
      >
        <Plus size={20} /> Créer un exercice{query.trim() && ` « ${query.trim()} »`}
      </button>
    </BottomSheet>
  )
}

function FilterChip({ label, color, active, onClick }: { label: string; color: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-9 shrink-0 rounded-full px-4 text-sm font-bold transition"
      style={{ backgroundColor: active ? color : withAlpha(color, 0.12), color: active ? 'white' : color }}
    >
      {label}
    </button>
  )
}
