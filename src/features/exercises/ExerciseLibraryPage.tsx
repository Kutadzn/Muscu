import { ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { MuscleDot } from '../../components/MuscleChip'
import { BottomSheet } from '../../components/ui/BottomSheet'
import { Button } from '../../components/ui/Button'
import { useConfirm } from '../../components/ui/confirmContext'
import { PageHeader } from '../../components/ui/PageHeader'
import { card } from '../../components/ui/styles'
import { addExercise, deleteExercise, restoreExercise, updateExercise } from '../../data/exercisesRepo'
import { EXERCISE_KIND_LABEL, MUSCLE_GROUP_INFO, MUSCLE_GROUPS } from '../../domain/muscleGroups'
import type { Exercise } from '../../domain/types'
import { useExercises } from '../../hooks/useData'
import { ExerciseForm } from './ExerciseForm'

/** Bibliothèque d'exercices, classée par groupe musculaire. */
export function ExerciseLibraryPage() {
  const exercises = useExercises()
  const confirm = useConfirm()
  // `null` = fermé, 'new' = création, sinon l'exercice en cours de modification.
  const [editing, setEditing] = useState<Exercise | 'new' | null>(null)

  const active = (exercises ?? []).filter((e) => !e.archived).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  const archived = (exercises ?? []).filter((e) => e.archived)

  const remove = async (exercise: Exercise) => {
    const ok = await confirm({
      title: `Supprimer « ${exercise.name} » ?`,
      message: 'S’il apparaît déjà dans ton historique ou un programme, il sera seulement archivé (masqué des listes).',
      confirmLabel: 'Supprimer',
      danger: true,
    })
    if (!ok) return
    await deleteExercise(exercise.id)
    setEditing(null)
  }

  return (
    <>
      <PageHeader
        title="Exercices"
        back
        backTo="/plus"
        actions={
          <Button size="sm" onClick={() => setEditing('new')}>
            <Plus size={18} /> Ajouter
          </Button>
        }
      />
      <div className="flex flex-col gap-4 px-4 pb-6">
        {MUSCLE_GROUPS.map((group) => {
          const items = active.filter((e) => e.muscleGroup === group)
          if (items.length === 0) return null
          const { label, color } = MUSCLE_GROUP_INFO[group]
          return (
            <section key={group} className="overflow-hidden rounded-3xl bg-white shadow-sm dark:bg-zinc-900">
              <h2 className="flex items-center gap-2 px-4 py-2.5 font-black text-white" style={{ backgroundColor: color }}>
                {label}
                <span className="ml-auto text-sm font-bold opacity-80">{items.length}</span>
              </h2>
              <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {items.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => setEditing(e)}
                      className="flex min-h-13 w-full items-center gap-2 px-4 py-2 text-left active:bg-zinc-50 dark:active:bg-zinc-800"
                    >
                      <span className="flex-1 font-semibold">{e.name}</span>
                      {e.kind !== 'weighted' && <span className="text-xs text-zinc-400">{EXERCISE_KIND_LABEL[e.kind]}</span>}
                      {e.isCustom && <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-bold text-accent">perso</span>}
                      <ChevronRight size={18} className="text-zinc-300" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}

        {archived.length > 0 && (
          <details className={card}>
            <summary className="cursor-pointer font-bold text-zinc-500">Exercices archivés ({archived.length})</summary>
            <ul className="mt-2 flex flex-col gap-1">
              {archived.map((e) => (
                <li key={e.id} className="flex items-center gap-2">
                  <MuscleDot group={e.muscleGroup} />
                  <span className="flex-1">{e.name}</span>
                  <Button size="sm" variant="secondary" onClick={() => void restoreExercise(e.id)}>
                    Restaurer
                  </Button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <BottomSheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Nouvel exercice' : 'Modifier l’exercice'}
      >
        {editing !== null && (
          <>
            <ExerciseForm
              key={editing === 'new' ? 'new' : editing.id}
              initial={editing === 'new' ? undefined : editing}
              submitLabel={editing === 'new' ? 'Créer' : 'Enregistrer'}
              onSubmit={async (value) => {
                if (editing === 'new') await addExercise(value)
                else await updateExercise(editing.id, value)
                setEditing(null)
              }}
            />
            {editing !== 'new' && (
              <Button variant="ghost" block className="mt-3 text-rose-500!" onClick={() => void remove(editing)}>
                Supprimer cet exercice
              </Button>
            )}
          </>
        )}
      </BottomSheet>
    </>
  )
}
