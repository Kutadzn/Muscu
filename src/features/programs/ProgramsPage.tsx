import { ArrowDown, ArrowUp, ChevronRight, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { MuscleDot } from '../../components/MuscleChip'
import { NameSheet } from '../../components/NameSheet'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { card } from '../../components/ui/styles'
import { createProgram, reorderPrograms } from '../../data/programsRepo'
import { plural } from '../../domain/format'
import { moveItem } from '../../domain/sessionOps'
import type { MuscleGroup } from '../../domain/types'
import { useExerciseMaps, usePrograms } from '../../hooks/useData'

/** Liste des programmes (séances types). */
export function ProgramsPage() {
  const programs = usePrograms()
  const { byId } = useExerciseMaps()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)

  const move = (index: number, direction: -1 | 1) => {
    if (!programs) return
    void reorderPrograms(moveItem(programs, index, direction).map((p) => p.id))
  }

  return (
    <>
      <PageHeader
        title="Programmes"
        actions={
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={18} /> Nouveau
          </Button>
        }
      />
      <div className="flex flex-col gap-3 px-4 pb-6">
        {programs?.length === 0 && (
          <EmptyState emoji="📋" title="Aucun programme">
            Crée une séance type (ex. « Pecs-Triceps ») pour la lancer en un tap.
          </EmptyState>
        )}

        {programs?.map((p, i) => {
          const groups = [...new Set(p.items.map((it) => byId.get(it.exerciseId)?.muscleGroup))].filter(
            (g): g is MuscleGroup => g !== undefined,
          )
          return (
            <div key={p.id} className="flex items-stretch gap-2">
              <Link to={`/programmes/${p.id}`} className={`${card} flex min-w-0 flex-1 items-center gap-3 active:scale-[0.98] transition`}>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-black">{p.name}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-zinc-500">
                    {groups.map((g) => (
                      <MuscleDot key={g} group={g} />
                    ))}
                    <span className="ml-0.5">{plural(p.items.length, 'exercice')}</span>
                  </p>
                </div>
                <ChevronRight className="shrink-0 text-zinc-400" />
              </Link>
              {programs.length > 1 && (
                <div className="flex flex-col gap-1">
                  <ReorderButton label="Monter" disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp size={18} />
                  </ReorderButton>
                  <ReorderButton label="Descendre" disabled={i === programs.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown size={18} />
                  </ReorderButton>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <NameSheet
        open={creating}
        title="Nouveau programme"
        placeholder="Ex. Pecs-Triceps"
        submitLabel="Créer"
        onClose={() => setCreating(false)}
        onSubmit={async (name) => {
          const id = await createProgram(name)
          setCreating(false)
          navigate(`/programmes/${id}`)
        }}
      />
    </>
  )
}

function ReorderButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid w-10 flex-1 place-items-center rounded-2xl bg-white text-zinc-500 shadow-sm disabled:opacity-30 dark:bg-zinc-900"
    >
      {children}
    </button>
  )
}
