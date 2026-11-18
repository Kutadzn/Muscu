import { ArrowDown, ArrowUp, LayoutList, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { LiquidGlass } from '../../components/liquid/LiquidGlass'
import { MUSCLE_GROUP_INFO } from '../../domain/muscleGroups'
import { NameSheet } from '../../components/NameSheet'
import { ProgramGlyph } from '../../components/ProgramGlyph'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { List, ListRow } from '../../components/ui/List'
import { PageHeader } from '../../components/ui/PageHeader'
import { SkeletonList } from '../../components/ui/Skeleton'
import { createProgram, reorderPrograms } from '../../data/programsRepo'
import { plural } from '../../domain/format'
import { moveItem } from '../../domain/sessionOps'
import type { MuscleGroup } from '../../domain/types'
import { useExerciseMaps, usePrograms } from '../../hooks/useData'

/** Liste des programmes (séances types). « Modifier » fait apparaître les flèches d'ordre. */
export function ProgramsPage() {
  const programs = usePrograms()
  const { byId } = useExerciseMaps()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [reordering, setReordering] = useState(false)

  const move = (index: number, direction: -1 | 1) => {
    if (!programs) return
    void reorderPrograms(moveItem(programs, index, direction).map((p) => p.id))
  }

  return (
    <>
      <PageHeader
        title="Programmes"
        actions={
          <>
            {programs && programs.length > 1 && (
              <Button variant="plain" size="sm" onClick={() => setReordering((r) => !r)}>
                {reordering ? 'OK' : 'Modifier'}
              </Button>
            )}
            <LiquidGlass radius="pill" bezel={12} strength={18} className="size-11">
              <button type="button" aria-label="Nouveau programme" onClick={() => setCreating(true)} className="grid size-full place-items-center rounded-full text-accent">
                <Plus size={22} strokeWidth={2.4} aria-hidden />
              </button>
            </LiquidGlass>
          </>
        }
      />
      <div className="px-4">
        {programs === undefined && <SkeletonList rows={3} />}
        {programs?.length === 0 && (
          <EmptyState icon={LayoutList} title="Aucun programme">
            Crée une séance type (ex. « Pecs-Triceps ») pour la lancer en un tap depuis l'onglet Séance.
            <Button className="mt-5" onClick={() => setCreating(true)}>
              Créer un programme
            </Button>
          </EmptyState>
        )}

        {programs && programs.length > 0 && (
          <List inset={64}>
            {programs.map((p, i) => {
              const groups = [...new Set(p.items.map((it) => byId.get(it.exerciseId)?.muscleGroup))].filter(
                (g): g is MuscleGroup => g !== undefined,
              )
              const groupNames = groups.map((g) => MUSCLE_GROUP_INFO[g].label).join(', ')
              return (
                <ListRow
                  key={p.id}
                  to={reordering ? undefined : `/programmes/${p.id}`}
                  leading={<ProgramGlyph groups={groups} />}
                  title={<span className="font-semibold">{p.name}</span>}
                  subtitle={[groupNames, plural(p.items.length, 'exercice')].filter(Boolean).join(' · ')}
                  trailing={
                    reordering && (
                      <span className="flex gap-1.5">
                        <ReorderButton label={`Monter ${p.name}`} disabled={i === 0} onClick={() => move(i, -1)}>
                          <ArrowUp size={17} strokeWidth={2.4} />
                        </ReorderButton>
                        <ReorderButton label={`Descendre ${p.name}`} disabled={i === programs.length - 1} onClick={() => move(i, 1)}>
                          <ArrowDown size={17} strokeWidth={2.4} />
                        </ReorderButton>
                      </span>
                    )
                  }
                />
              )
            })}
          </List>
        )}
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
      className="fill grid size-9 place-items-center rounded-full text-accent transition-[transform,background-color] duration-150 active:scale-[0.94] active:bg-fill-2 disabled:text-label-3"
    >
      {children}
    </button>
  )
}
