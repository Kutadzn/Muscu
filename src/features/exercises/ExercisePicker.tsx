import { Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { MuscleTile } from '../../components/MuscleChip'
import { Button } from '../../components/ui/Button'
import { List, ListRow } from '../../components/ui/List'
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
      <div className="sticky top-0 z-10 -mx-5 bg-[var(--glass-strong)] px-5 pb-3">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-label-2" aria-hidden />
          <input
            className={`${input} pl-10`}
            type="search"
            enterKeyHint="search"
            aria-label="Rechercher un exercice"
            placeholder="Rechercher…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1">
          <FilterChip label="Tous" active={group === null} color="#007aff" onClick={() => setGroup(null)} />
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
        <section key={section.group} className="mb-5">
          <h3 className="mb-2 flex items-center gap-2 px-1 text-headline">
            <MuscleTile group={section.group} size={24} />
            {MUSCLE_GROUP_INFO[section.group].label}
          </h3>
          <List>
            {section.items.map((e) => (
              <ListRow key={e.id} onClick={() => pick(e.id)} title={e.name} trailing={<Plus size={20} className="text-accent" aria-hidden />} />
            ))}
          </List>
        </section>
      ))}

      {grouped.length === 0 && <p className="py-6 text-center text-label-2">Aucun exercice trouvé.</p>}

      <Button variant="secondary" size="lg" block className="mt-1" onClick={() => setCreating(true)}>
        <Plus size={20} strokeWidth={2.6} aria-hidden /> Créer un exercice{query.trim() && ` « ${query.trim()} »`}
      </Button>
    </BottomSheet>
  )
}

function FilterChip({ label, color, active, onClick }: { label: string; color: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-8 shrink-0 rounded-full px-3.5 text-subhead font-semibold transition-[transform,background-color,color] duration-150 active:scale-[0.96]"
      aria-pressed={active}
      style={{ backgroundColor: active ? color : withAlpha(color, 0.12), color: active ? 'white' : color }}
    >
      {label}
    </button>
  )
}
