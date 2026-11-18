import { ArrowDown, ArrowUp, Copy, ListPlus, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { LiquidGlass } from '../../components/liquid/LiquidGlass'
import { MuscleTile } from '../../components/MuscleChip'
import { List, ListRow } from '../../components/ui/List'
import { sectionTitle } from '../../components/ui/styles'
import { MUSCLE_GROUP_INFO } from '../../domain/muscleGroups'
import { NameSheet } from '../../components/NameSheet'
import { Button } from '../../components/ui/Button'
import { useConfirm } from '../../components/ui/confirmContext'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { Stepper } from '../../components/ui/Stepper'
import { deleteProgram, duplicateProgram, renameProgram, setProgramItems } from '../../data/programsRepo'
import { getActiveSession, startSession } from '../../data/sessionsRepo'
import { moveItem } from '../../domain/sessionOps'
import type { ProgramItem } from '../../domain/types'
import { newUid } from '../../domain/uid'
import { useExerciseMaps, useProgram } from '../../hooks/useData'
import { ExercisePicker } from '../exercises/ExercisePicker'

const roundInt = (n: number) => Math.round(n)

/** Édition d'un programme : exercices, séries × reps visés, ordre. */
export function ProgramEditPage() {
  const id = Number(useParams().id)
  const program = useProgram(id)
  const { byId } = useExerciseMaps()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)

  if (program === undefined) return null // chargement
  if (program === null) return <PageHeader title="Programme introuvable" back backTo="/programmes" />

  const save = (items: ProgramItem[]) => void setProgramItems(id, items)
  const patchItem = (uid: string, patch: Partial<ProgramItem>) =>
    save(program.items.map((it) => (it.uid === uid ? { ...it, ...patch } : it)))

  const launch = async () => {
    const active = await getActiveSession()
    if (active) {
      const goOn = await confirm({
        title: 'Une séance est déjà en cours',
        message: 'Termine-la ou abandonne-la avant d’en lancer une autre.',
        confirmLabel: 'Voir la séance',
      })
      if (goOn) navigate('/')
      return
    }
    await startSession(program)
    navigate('/')
  }

  const remove = async () => {
    const ok = await confirm({
      title: `Supprimer « ${program.name} » ?`,
      message: 'Les séances déjà faites avec ce programme restent dans l’historique.',
      confirmLabel: 'Supprimer',
      danger: true,
    })
    if (ok) {
      await deleteProgram(id)
      navigate('/programmes')
    }
  }

  return (
    <>
      <PageHeader
        title={program.name}
        back
        backTo="/programmes"
        actions={
          <LiquidGlass radius="pill" bezel={12} strength={18} className="size-11">
            <button type="button" aria-label="Renommer" onClick={() => setRenaming(true)} className="grid size-full place-items-center rounded-full text-accent">
              <Pencil size={19} aria-hidden />
            </button>
          </LiquidGlass>
        }
      />

      <div className="flex flex-col gap-4 px-4">
        <Button size="xl" block disabled={program.items.length === 0} onClick={() => void launch()}>
          <Play size={18} fill="currentColor" aria-hidden /> Lancer la séance
        </Button>

        <h2 className={`${sectionTitle} mt-4 mb-0`}>Exercices</h2>
        {program.items.length === 0 && (
          <EmptyState icon={ListPlus} title="Programme vide">
            Ajoute les exercices de cette séance type.
          </EmptyState>
        )}

        {program.items.map((item, i) => {
          const ex = byId.get(item.exerciseId)
          const repsLabel = ex?.kind === 'timed' ? 'Secondes' : 'Reps'
          return (
            <article key={item.uid} className="surface overflow-hidden rounded-[22px]">
              <div className="p-4 pb-2">
                <div className="flex items-center gap-3">
                  {ex && <MuscleTile group={ex.muscleGroup} size={36} />}
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-headline leading-tight">{ex?.name ?? 'Exercice supprimé'}</p>
                    <p className="tabular text-footnote text-label-2">
                      {ex && `${MUSCLE_GROUP_INFO[ex.muscleGroup].label} · `}
                      {item.sets} × {item.repMin}
                      {item.repMax !== item.repMin && `–${item.repMax}`}
                    </p>
                  </div>
                  <IconButton label="Monter" disabled={i === 0} onClick={() => save(moveItem(program.items, i, -1))}>
                    <ArrowUp size={18} />
                  </IconButton>
                  <IconButton label="Descendre" disabled={i === program.items.length - 1} onClick={() => save(moveItem(program.items, i, 1))}>
                    <ArrowDown size={18} />
                  </IconButton>
                  <IconButton label="Retirer" danger onClick={() => save(program.items.filter((it) => it.uid !== item.uid))}>
                    <Trash2 size={18} />
                  </IconButton>
                </div>

                <div className="mt-3 flex flex-col">
                  <Field label="Séries">
                    <Stepper compact label="Nombre de séries" value={item.sets} step={1} min={1} normalize={roundInt} onChange={(sets) => patchItem(item.uid, { sets })} />
                  </Field>
                  <Field label={repsLabel}>
                    <Stepper
                      compact
                      label={`${repsLabel} minimum`}
                      value={item.repMin}
                      step={1}
                      min={1}
                      normalize={roundInt}
                      // Si le minimum dépasse le maximum, on pousse le maximum avec lui.
                      onChange={(repMin) => patchItem(item.uid, { repMin, repMax: Math.max(repMin, item.repMax) })}
                    />
                    <span className="px-0.5 text-subhead text-label-3">à</span>
                    <Stepper
                      compact
                      label={`${repsLabel} maximum`}
                      value={item.repMax}
                      step={1}
                      min={1}
                      normalize={roundInt}
                      onChange={(repMax) => patchItem(item.uid, { repMax, repMin: Math.min(repMax, item.repMin) })}
                    />
                  </Field>
                </div>
              </div>
            </article>
          )
        })}

        <Button variant="secondary" size="lg" block onClick={() => setPickerOpen(true)}>
          <Plus size={20} strokeWidth={2.6} aria-hidden /> Ajouter un exercice
        </Button>

        <List className="mt-6" inset={52}>
          <ListRow
            onClick={async () => {
              const copyId = await duplicateProgram(id)
              if (copyId !== undefined) navigate(`/programmes/${copyId}`)
            }}
            leading={<Copy size={20} className="text-accent" aria-hidden />}
            title={<span className="text-accent">Dupliquer le programme</span>}
          />
          <ListRow
            onClick={() => void remove()}
            leading={<Trash2 size={20} className="text-danger" aria-hidden />}
            title={<span className="text-danger">Supprimer le programme</span>}
          />
        </List>
      </div>

      <ExercisePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={(exerciseId) => {
          const kind = byId.get(exerciseId)?.kind
          const item: ProgramItem =
            kind === 'timed'
              ? { uid: newUid(), exerciseId, sets: 3, repMin: 30, repMax: 45 }
              : { uid: newUid(), exerciseId, sets: 3, repMin: 8, repMax: 12 }
          save([...program.items, item])
        }}
      />

      <NameSheet
        open={renaming}
        title="Renommer"
        initial={program.name}
        submitLabel="Enregistrer"
        onClose={() => setRenaming(false)}
        onSubmit={async (name) => {
          await renameProgram(id, name)
          setRenaming(false)
        }}
      />
    </>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 border-t-[0.5px] border-separator py-2">
      <span className="w-14 shrink-0 text-subhead text-label-2">{label}</span>
      {children}
    </div>
  )
}

function IconButton({
  label,
  onClick,
  disabled = false,
  danger = false,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid size-9 shrink-0 place-items-center rounded-full transition-[transform,background-color] duration-150 active:scale-[0.94] disabled:opacity-30 ${
        danger ? 'bg-danger/12 text-danger' : 'fill text-accent'
      }`}
    >
      {children}
    </button>
  )
}
