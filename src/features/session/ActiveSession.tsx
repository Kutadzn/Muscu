import { Dumbbell, Plus, Timer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { haptic } from '../../components/haptics'
import { LiquidGlass } from '../../components/liquid/LiquidGlass'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Section } from '../../components/ui/List'
import { useConfirm } from '../../components/ui/confirmContext'
import { PageHeader } from '../../components/ui/PageHeader'
import { addExerciseToSession, deleteSession, finish, updateSession } from '../../data/sessionsRepo'
import { SETTINGS } from '../../data/settingsRepo'
import { findBrokenRecords, setsOfExercise, statsForSets, type RecordBroken } from '../../domain/calc/records'
import { formatClock } from '../../domain/format'
import { formatRecordValue, recordLabel } from '../../domain/recordLabels'
import { hasWorkingSets, setNote, toggleSetDone } from '../../domain/sessionOps'
import type { Session } from '../../domain/types'
import { useExerciseMaps, useSetting } from '../../hooks/useData'
import { useExerciseHistory } from '../../hooks/useExerciseHistory'
import { useNow } from '../../hooks/useNow'
import { useCelebrate } from '../celebration/celebrationContext'
import { ExercisePicker } from '../exercises/ExercisePicker'
import { useRestTimer } from '../restTimer/restTimerContext'
import { NoteField } from './NoteField'
import { SessionExerciseList } from './SessionExerciseList'

/** Écran principal : la séance en cours. */
export function ActiveSession({ session }: { session: Session }) {
  const navigate = useNavigate()
  const confirm = useConfirm()
  const celebrate = useCelebrate()
  const restTimer = useRestTimer()
  const autoRest = useSetting('autoRestTimer') ?? SETTINGS.autoRestTimer
  const now = useNow()
  const [pickerOpen, setPickerOpen] = useState(false)

  const { byId, kinds } = useExerciseMaps()
  const history = useExerciseHistory(session.exerciseIds, kinds, session.id)

  /** Records battus pendant la séance, par exercice (recalculé à chaque changement). */
  const brokenByExercise = useMemo(() => {
    const map = new Map<number, RecordBroken[]>()
    for (const id of session.exerciseIds) {
      const kind = kinds.get(id) ?? 'weighted'
      const previous = history.records.get(id)
      if (!previous) continue
      map.set(id, findBrokenRecords(id, previous, statsForSets(setsOfExercise(session, id), kind), kind))
    }
    return map
  }, [session, kinds, history.records])

  /** Validation d'une série : enregistrement + minuteur de repos + éventuelle célébration. */
  const handleToggleDone = (uid: string, index: number) => {
    const entry = session.exercises.find((e) => e.uid === uid)
    const set = entry?.sets[index]
    if (!entry || !set) return
    const next = toggleSetDone(session, uid, index, Date.now())
    void updateSession(session.id, (s) => toggleSetDone(s, uid, index, Date.now()))
    if (set.done) return // on vient de dévalider : rien d'autre à faire

    haptic('medium')
    if (autoRest && !set.warmup) restTimer.start()

    // Records : on compare ce qui était battu avant et après cette série.
    const id = entry.exerciseId
    const kind = kinds.get(id) ?? 'weighted'
    const previous = history.records.get(id)
    if (!previous) return
    const before = new Set(brokenByExercise.get(id)?.map((r) => r.type))
    const after = findBrokenRecords(id, previous, statsForSets(setsOfExercise(next, id), kind), kind)
    const fresh = after.filter((r) => !before.has(r.type))
    if (fresh.length > 0) {
      celebrate({
        exerciseName: byId.get(id)?.name ?? '',
        lines: fresh.map((r) => `${recordLabel(r.type, kind)} : ${formatRecordValue(r.type, kind, r.value)}`),
      })
    }
  }

  const handleFinish = async () => {
    if (!hasWorkingSets(session)) {
      const discard = await confirm({
        title: 'Aucune série validée',
        message: 'Valide au moins une série avec ✓, ou abandonne cette séance.',
        confirmLabel: 'Abandonner',
        cancelLabel: 'Continuer',
        danger: true,
      })
      if (discard) {
        await deleteSession(session.id)
        restTimer.stop()
      }
      return
    }
    const pendingSets = session.exercises.reduce((n, e) => n + e.sets.filter((s) => !s.done).length, 0)
    const ok = await confirm({
      title: 'Terminer la séance ?',
      message:
        pendingSets === 0
          ? undefined
          : pendingSets === 1
            ? '1 série non validée sera retirée.'
            : `${pendingSets} séries non validées seront retirées.`,
      confirmLabel: 'Terminer',
    })
    if (!ok) return
    await finish(session.id)
    restTimer.stop()
    navigate(`/seance/resume/${session.id}`)
  }

  const handleAbandon = async () => {
    const ok = await confirm({
      title: 'Abandonner la séance ?',
      message: 'Toutes les séries de cette séance seront perdues.',
      confirmLabel: 'Abandonner',
      danger: true,
    })
    if (ok) {
      await deleteSession(session.id)
      restTimer.stop()
    }
  }

  return (
    <>
      <PageHeader
        title={session.programName ?? 'Séance libre'}
        subtitle={
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-success" aria-hidden />
            En cours ·<span className="tabular font-rounded font-semibold text-label">{formatClock(now - session.startedAt)}</span>
          </span>
        }
        actions={
          <>
            <LiquidGlass radius="pill" bezel={12} strength={18} className="size-11">
              <button
                type="button"
                aria-label="Démarrer un repos"
                onClick={() => restTimer.start()}
                className="grid size-full place-items-center rounded-full"
              >
                <Timer size={21} aria-hidden />
              </button>
            </LiquidGlass>
            <Button onClick={handleFinish}>Terminer</Button>
          </>
        }
      />

      <div className="flex flex-col gap-4 px-4">
        {session.exercises.length === 0 && (
          <EmptyState icon={Dumbbell} title="Séance vide">
            Ajoute ton premier exercice pour commencer.
          </EmptyState>
        )}

        <SessionExerciseList
          session={session}
          byId={byId}
          lastPerf={history.lastPerf}
          brokenByExercise={brokenByExercise}
          onToggleDone={handleToggleDone}
        />

        <Button size="xl" variant={session.exercises.length === 0 ? 'primary' : 'secondary'} block onClick={() => setPickerOpen(true)}>
          <Plus size={20} strokeWidth={2.6} aria-hidden /> Ajouter un exercice
        </Button>

        <Section title="Note" className="mt-4">
          <NoteField value={session.note} onSave={(note) => void updateSession(session.id, (s) => setNote(s, note))} />
        </Section>

        <Button variant="plain" onClick={handleAbandon} className="mx-auto text-danger!">
          Abandonner la séance
        </Button>
      </div>

      <ExercisePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={(exerciseId) => void addExerciseToSession(session.id, exerciseId)}
      />
    </>
  )
}
