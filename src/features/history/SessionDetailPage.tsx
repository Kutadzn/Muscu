import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { MuscleTile } from '../../components/MuscleChip'
import { LiquidGlass } from '../../components/liquid/LiquidGlass'
import { Button } from '../../components/ui/Button'
import { List, ListRow, Section } from '../../components/ui/List'
import { useConfirm } from '../../components/ui/confirmContext'
import { PageHeader } from '../../components/ui/PageHeader'
import { card } from '../../components/ui/styles'
import { addExerciseToSession, deleteSession, updateSession } from '../../data/sessionsRepo'
import { summarizeSets } from '../../domain/calc/lastPerformance'
import { formatDateLong, formatKg, formatNumber, formatSeconds, formatTime } from '../../domain/format'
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
        title={formatDateLong(session.startedAt)}
        subtitle={`${session.programName ?? 'Séance libre'} · ${formatTime(session.startedAt)}`}
        back
        backTo="/historique"
        actions={
          editing ? (
            <Button onClick={() => setEditing(false)}>
              <Check size={18} strokeWidth={2.8} aria-hidden /> OK
            </Button>
          ) : (
            <LiquidGlass radius="pill" bezel={12} strength={18} className="size-11">
              <button type="button" aria-label="Modifier la séance" onClick={() => setEditing(true)} className="grid size-full place-items-center rounded-full text-accent">
                <Pencil size={19} aria-hidden />
              </button>
            </LiquidGlass>
          )
        }
      />

      <div className="flex flex-col gap-8 px-4">
        <SessionStats session={session} kinds={kinds} records={records} />
        <RecordList records={records} byId={byId} />

        {editing ? (
          <div className="flex flex-col gap-4">
            <SessionExerciseList session={session} byId={byId} lastPerf={history.lastPerf} brokenByExercise={brokenByExercise} />
            <Button variant="secondary" size="lg" block onClick={() => setPickerOpen(true)}>
              <Plus size={20} strokeWidth={2.6} aria-hidden /> Ajouter un exercice
            </Button>
            <NoteField value={session.note} onSave={(note) => void updateSession(id, (s) => setNote(s, note))} />
          </div>
        ) : (
          <>
            <Section title="Exercices">
              <div className="flex flex-col gap-3">
                {session.exercises.map((e) => (
                  <ExerciseSummary key={e.uid} exercise={byId.get(e.exerciseId)} sets={e.sets} />
                ))}
              </div>
            </Section>
            {session.note && (
              <Section title="Note">
                <p className={`${card} whitespace-pre-wrap text-body`}>{session.note}</p>
              </Section>
            )}
          </>
        )}

        <List inset={52}>
          <ListRow
            onClick={() => void remove()}
            leading={<Trash2 size={20} className="text-danger" aria-hidden />}
            title={<span className="text-danger">Supprimer la séance</span>}
          />
        </List>
      </div>

      <ExercisePicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={(exId) => void addExerciseToSession(id, exId)} />
    </>
  )
}

/** Lecture seule : une carte par exercice avec la liste de ses séries. */
function ExerciseSummary({ exercise, sets }: { exercise: Exercise | undefined; sets: readonly SetEntry[] }) {
  const kind = exercise?.kind ?? 'weighted'
  const labels = setLabels(sets)
  return (
    <article className="overflow-hidden surface rounded-[22px]">
      <div className="p-4">
        <div className="flex items-center gap-3">
          {exercise && <MuscleTile group={exercise.muscleGroup} />}
          <div className="min-w-0">
            <h3 className="text-headline leading-tight font-bold">{exercise?.name ?? 'Exercice supprimé'}</h3>
            <p className="text-subhead text-label-2">{summarizeSets(sets, kind)}</p>
          </div>
        </div>
        <ol className="mt-2 flex flex-col gap-1">
          {sets.map((s, i) => (
            <li key={i} className="tabular flex items-center gap-3">
              <span className={`w-6 text-center font-bold ${s.warmup ? 'text-gold' : 'text-label-3'}`}>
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
