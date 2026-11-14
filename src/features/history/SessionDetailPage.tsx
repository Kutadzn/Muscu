import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { MuscleChip } from '../../components/MuscleChip'
import { Button } from '../../components/ui/Button'
import { useConfirm } from '../../components/ui/confirmContext'
import { PageHeader } from '../../components/ui/PageHeader'
import { card } from '../../components/ui/styles'
import { addExerciseToSession, deleteSession, updateSession } from '../../data/sessionsRepo'
import { summarizeSets } from '../../domain/calc/lastPerformance'
import { formatDateLong, formatKg, formatNumber, formatSeconds, formatTime } from '../../domain/format'
import { MUSCLE_GROUP_INFO } from '../../domain/muscleGroups'
import { setNote } from '../../domain/sessionOps'
import type { RecordBroken } from '../../domain/calc/records'
import type { Exercise, ExerciseKind, SetEntry } from '../../domain/types'
import { useExerciseMaps, useSession } from '../../hooks/useData'
import { useExerciseHistory } from '../../hooks/useExerciseHistory'
import { useRecordsBySession } from '../../hooks/useRecordsBySession'
import { ExercisePicker } from '../exercises/ExercisePicker'
import { NoteField } from '../session/NoteField'
import { RecordList } from '../session/RecordList'
import { SessionExerciseList } from '../session/SessionExerciseList'
import { SessionStats } from '../session/SessionStats'
import { setLabels } from '../session/setLabels'

const NO_RECORDS: RecordBroken[] = []

/** Détail d'une séance passée, avec mode modification et suppression. */
export function SessionDetailPage() {
  const id = Number(useParams().id)
  const session = useSession(id)
  const { byId, kinds } = useExerciseMaps()
  const records = useRecordsBySession().get(id) ?? NO_RECORDS
  const history = useExerciseHistory(session?.exerciseIds ?? [], kinds, id)
  const navigate = useNavigate()
  const confirm = useConfirm()
  const [editing, setEditing] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)

  if (session === undefined) return null
  if (session === null) return <PageHeader title="Séance introuvable" back backTo="/historique" />

  const remove = async () => {
    const ok = await confirm({
      title: 'Supprimer cette séance ?',
      message: 'Elle disparaîtra de l’historique et des records. Action définitive.',
      confirmLabel: 'Supprimer',
      danger: true,
    })
    if (ok) {
      await deleteSession(id)
      navigate('/historique')
    }
  }

  // Records battus regroupés par exercice (pour les badges des cartes en mode édition)
  const brokenByExercise = new Map<number, RecordBroken[]>()
  for (const r of records) brokenByExercise.set(r.exerciseId, [...(brokenByExercise.get(r.exerciseId) ?? []), r])

  return (
    <>
      <PageHeader
        title={<span className="first-letter:uppercase">{formatDateLong(session.startedAt)}</span>}
        subtitle={`${session.programName ?? 'Séance libre'} · ${formatTime(session.startedAt)}`}
        back
        backTo="/historique"
        actions={
          editing ? (
            <Button size="sm" variant="success" onClick={() => setEditing(false)}>
              <Check size={18} /> OK
            </Button>
          ) : (
            <button
              type="button"
              aria-label="Modifier la séance"
              onClick={() => setEditing(true)}
              className="grid size-10 place-items-center rounded-full active:bg-zinc-200 dark:active:bg-zinc-800"
            >
              <Pencil size={20} />
            </button>
          )
        }
      />

      <div className="flex flex-col gap-4 px-4 pb-6">
        <SessionStats session={session} kinds={kinds} records={records} />
        <RecordList records={records} byId={byId} />

        {editing ? (
          <div className="-mx-2 flex flex-col gap-4">
            <SessionExerciseList session={session} byId={byId} lastPerf={history.lastPerf} brokenByExercise={brokenByExercise} />
            <Button variant="secondary" size="lg" block onClick={() => setPickerOpen(true)}>
              <Plus size={22} /> Ajouter un exercice
            </Button>
            <NoteField value={session.note} onSave={(note) => void updateSession(id, (s) => setNote(s, note))} />
          </div>
        ) : (
          <>
            {session.exercises.map((e) => (
              <ExerciseSummary key={e.uid} exercise={byId.get(e.exerciseId)} sets={e.sets} />
            ))}
            {session.note && <p className={`${card} whitespace-pre-wrap text-zinc-600 dark:text-zinc-300`}>📝 {session.note}</p>}
          </>
        )}

        <Button variant="ghost" block className="text-rose-500!" onClick={() => void remove()}>
          <Trash2 size={18} /> Supprimer la séance
        </Button>
      </div>

      <ExercisePicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={(exId) => void addExerciseToSession(id, exId)} />
    </>
  )
}

/** Lecture seule : une carte par exercice avec la liste de ses séries. */
function ExerciseSummary({ exercise, sets }: { exercise: Exercise | undefined; sets: readonly SetEntry[] }) {
  const kind = exercise?.kind ?? 'weighted'
  const color = exercise ? MUSCLE_GROUP_INFO[exercise.muscleGroup].color : '#a1a1aa'
  const labels = setLabels(sets)
  return (
    <article className="overflow-hidden rounded-3xl bg-white shadow-sm dark:bg-zinc-900">
      <div className="h-1.5" style={{ backgroundColor: color }} />
      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-black">{exercise?.name ?? 'Exercice supprimé'}</h3>
          {exercise && <MuscleChip group={exercise.muscleGroup} />}
        </div>
        <p className="text-sm text-zinc-500">{summarizeSets(sets, kind)}</p>
        <ol className="mt-2 flex flex-col gap-1">
          {sets.map((s, i) => (
            <li key={i} className="tabular flex items-center gap-3">
              <span className={`w-6 text-center font-black ${s.warmup ? 'text-amber-500' : 'text-zinc-400'}`}>
                {labels[i]}
              </span>
              <span className="font-semibold">{formatSet(s, kind)}</span>
            </li>
          ))}
        </ol>
      </div>
    </article>
  )
}

function formatSet(s: SetEntry, kind: ExerciseKind): string {
  if (kind === 'timed') return formatSeconds(s.reps)
  if (kind === 'bodyweight') return s.weight > 0 ? `${s.reps} reps · lest ${formatKg(s.weight)}` : `${s.reps} reps`
  return `${formatNumber(s.weight)} kg × ${s.reps}`
}
