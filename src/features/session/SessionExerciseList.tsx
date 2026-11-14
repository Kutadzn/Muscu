import { useConfirm } from '../../components/ui/confirmContext'
import { updateSession } from '../../data/sessionsRepo'
import type { LastPerformance } from '../../domain/calc/lastPerformance'
import type { RecordBroken } from '../../domain/calc/records'
import { addSet, moveExercise, removeExercise, removeSet, toggleSetDone, updateSet } from '../../domain/sessionOps'
import type { Exercise, Session } from '../../domain/types'
import { ExerciseCard } from './ExerciseCard'

interface SessionExerciseListProps {
  session: Session
  byId: ReadonlyMap<number, Exercise>
  lastPerf: ReadonlyMap<number, LastPerformance | null>
  /** Records battus pendant la séance, par id d'exercice. */
  brokenByExercise: ReadonlyMap<number, RecordBroken[]>
  /** Remplace le comportement par défaut du bouton ✓ (la séance en cours y ajoute minuteur et records). */
  onToggleDone?: (uid: string, index: number) => void
}

/**
 * Liste éditable des exercices d'une séance. Utilisée pour la séance en cours ET pour
 * modifier une séance passée dans l'historique : chaque action enregistre directement en base.
 */
export function SessionExerciseList({ session, byId, lastPerf, brokenByExercise, onToggleDone }: SessionExerciseListProps) {
  const confirm = useConfirm()
  const save = (op: (s: Session) => Session) => updateSession(session.id, op)

  return (
    <div className="flex flex-col gap-4">
      {session.exercises.map((entry, i) => {
        const exercise = byId.get(entry.exerciseId)
        const last = lastPerf.get(entry.exerciseId)?.sets ?? null
        return (
          <ExerciseCard
            key={entry.uid}
            entry={entry}
            exercise={exercise}
            lastPerf={lastPerf.get(entry.exerciseId)}
            broken={brokenByExercise.get(entry.exerciseId) ?? []}
            onChangeSet={(index, patch) => save((s) => updateSet(s, entry.uid, index, patch))}
            onToggleDone={(index) =>
              onToggleDone ? onToggleDone(entry.uid, index) : save((s) => toggleSetDone(s, entry.uid, index, Date.now()))
            }
            onAddSet={() => save((s) => addSet(s, entry.uid, last))}
            onRemoveLastSet={() => save((s) => removeSet(s, entry.uid, entry.sets.length - 1))}
            onRemove={async () => {
              const ok = await confirm({
                title: `Retirer « ${exercise?.name ?? 'cet exercice'} » ?`,
                message: 'Ses séries de cette séance seront supprimées.',
                confirmLabel: 'Retirer',
                danger: true,
              })
              if (ok) await save((s) => removeExercise(s, entry.uid))
            }}
            onMove={(direction) => save((s) => moveExercise(s, entry.uid, direction))}
            canMoveUp={i > 0}
            canMoveDown={i < session.exercises.length - 1}
          />
        )
      })}
    </div>
  )
}
