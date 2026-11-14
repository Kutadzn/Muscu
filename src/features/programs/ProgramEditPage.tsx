import { ArrowDown, ArrowUp, Copy, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { MuscleChip } from '../../components/MuscleChip'
import { NameSheet } from '../../components/NameSheet'
import { Button } from '../../components/ui/Button'
import { useConfirm } from '../../components/ui/confirmContext'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { Stepper } from '../../components/ui/Stepper'
import { deleteProgram, duplicateProgram, renameProgram, setProgramItems } from '../../data/programsRepo'
import { getActiveSession, startSession } from '../../data/sessionsRepo'
import { MUSCLE_GROUP_INFO } from '../../domain/muscleGroups'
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
          <button
            type="button"
            aria-label="Renommer"
            onClick={() => setRenaming(true)}
            className="grid size-10 place-items-center rounded-full active:bg-zinc-200 dark:active:bg-zinc-800"
          >
            <Pencil size={20} />
          </button>
        }
      />

      <div className="flex flex-col gap-3 px-3 pb-6">
        {program.items.length === 0 && (
          <EmptyState emoji="🏗️" title="Programme vide">
            Ajoute les exercices de cette séance type.
          </EmptyState>
        )}

        {program.items.map((item, i) => {
          const ex = byId.get(item.exerciseId)
          const color = ex ? MUSCLE_GROUP_INFO[ex.muscleGroup].color : '#a1a1aa'
          const repsLabel = ex?.kind === 'timed' ? 'Secondes' : 'Reps'
          return (
            <article key={item.uid} className="overflow-hidden rounded-3xl bg-white shadow-sm dark:bg-zinc-900">
              <div className="h-1.5" style={{ backgroundColor: color }} />
              <div className="p-3">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1 px-1">
                    <p className="text-lg leading-tight font-black">{ex?.name ?? 'Exercice supprimé'}</p>
                    <div className="mt-1 flex items-center gap-2">
                      {ex && <MuscleChip group={ex.muscleGroup} />}
                      <span className="tabular text-sm font-bold text-zinc-500">
                        {item.sets} × {item.repMin}
                        {item.repMax !== item.repMin && `-${item.repMax}`}
                      </span>
                    </div>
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

                <div className="mt-3 flex flex-col gap-2">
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
                    <span className="px-1 text-sm font-bold text-zinc-400">à</span>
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
          <Plus size={22} /> Ajouter un exercice
        </Button>

        <Button size="xl" block disabled={program.items.length === 0} onClick={() => void launch()}>
          <Play size={24} fill="currentColor" /> Lancer la séance
        </Button>

        <div className="mt-2 flex gap-3">
          <Button
            variant="ghost"
            className="flex-1"
            onClick={async () => {
              const copyId = await duplicateProgram(id)
              if (copyId !== undefined) navigate(`/programmes/${copyId}`)
            }}
          >
            <Copy size={18} /> Dupliquer
          </Button>
          <Button variant="ghost" className="flex-1 text-rose-500!" onClick={() => void remove()}>
            <Trash2 size={18} /> Supprimer
          </Button>
        </div>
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
    <div className="flex items-center gap-2 rounded-2xl bg-zinc-50 py-1 pr-1 pl-3 dark:bg-zinc-800/50">
      <span className="w-16 shrink-0 text-sm font-bold text-zinc-500">{label}</span>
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
      className={`grid size-10 shrink-0 place-items-center rounded-full disabled:opacity-25 ${
        danger ? 'text-rose-500 active:bg-rose-500/10' : 'text-zinc-500 active:bg-zinc-100 dark:active:bg-zinc-800'
      }`}
    >
      {children}
    </button>
  )
}
