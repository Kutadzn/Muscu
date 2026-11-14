import { CalendarDays, Flame, Play, Zap } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router'
import { MuscleDot } from '../../components/MuscleChip'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import { card } from '../../components/ui/styles'
import { startSession } from '../../data/sessionsRepo'
import { countInMonth, weekStreak } from '../../domain/calc/streak'
import { formatRelativeDay, plural } from '../../domain/format'
import type { MuscleGroup, Program } from '../../domain/types'
import { useDoneSessions, useExerciseMaps, usePrograms } from '../../hooks/useData'
import { useNow } from '../../hooks/useNow'
import { BackupReminder } from '../backup/BackupReminder'

/** Accueil de l'onglet Séance quand aucune séance n'est en cours. */
export function SessionStart() {
  const programs = usePrograms()
  const sessions = useDoneSessions()
  const { byId } = useExerciseMaps()
  const nowTs = useNow(60_000)

  const stats = useMemo(() => {
    const dates = (sessions ?? []).map((s) => s.startedAt)
    const now = new Date(nowTs)
    return {
      streak: weekStreak(dates, now.getTime()),
      thisMonth: countInMonth(dates, now.getFullYear(), now.getMonth()),
    }
  }, [sessions, nowTs])

  /** Date de la dernière séance faite avec chaque programme. */
  const lastByProgram = useMemo(() => {
    const map = new Map<number, number>()
    for (const s of sessions ?? []) {
      if (s.programId !== undefined && !map.has(s.programId)) map.set(s.programId, s.startedAt)
    }
    return map
  }, [sessions])

  const groupsOf = (p: Program): MuscleGroup[] => [
    ...new Set(p.items.map((i) => byId.get(i.exerciseId)?.muscleGroup).filter((g): g is MuscleGroup => g !== undefined)),
  ]

  return (
    <>
      <PageHeader title="Séance" subtitle="Prêt à soulever ? 💪" />
      <div className="flex flex-col gap-5 px-4 pb-6">
        <BackupReminder />

        <div className="grid grid-cols-2 gap-3">
          <StatTile icon={<Flame className="text-orange-500" />} value={stats.streak} label={stats.streak > 1 ? 'semaines d’affilée' : 'semaine d’affilée'} />
          <StatTile icon={<CalendarDays className="text-sky-500" />} value={stats.thisMonth} label={stats.thisMonth > 1 ? 'séances ce mois' : 'séance ce mois'} />
        </div>

        <Button size="xl" block onClick={() => void startSession()}>
          <Zap size={26} /> Séance libre
        </Button>

        <section>
          <h2 className="mb-2 px-1 text-sm font-black tracking-wide text-zinc-500 uppercase">Depuis un programme</h2>
          {programs?.length === 0 && (
            <Link to="/programmes" className={`${card} block text-center text-zinc-500`}>
              Aucun programme pour l'instant.
              <br />
              <span className="font-bold text-accent">Créer mon premier programme →</span>
            </Link>
          )}
          <ul className="flex flex-col gap-3">
            {programs?.map((p) => {
              const last = lastByProgram.get(p.id)
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => void startSession(p)}
                    disabled={p.items.length === 0}
                    className={`${card} flex w-full items-center gap-3 text-left transition active:scale-[0.98] disabled:opacity-50`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-lg font-black">{p.name}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-sm text-zinc-500">
                        {groupsOf(p).map((g) => (
                          <MuscleDot key={g} group={g} />
                        ))}
                        <span className="ml-0.5">
                          {plural(p.items.length, 'exercice')}
                          {last !== undefined && ` · ${formatRelativeDay(last)}`}
                        </span>
                      </p>
                    </div>
                    <span className="grid size-12 shrink-0 place-items-center rounded-full border border-white/25 bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/35">
                      <Play size={22} fill="currentColor" />
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </>
  )
}

function StatTile({ icon, value, label }: { icon: ReactNode; value: number; label: string }) {
  return (
    <div className={`${card} flex items-center gap-3`}>
      {icon}
      <div>
        <p className="tabular text-3xl leading-none font-black">{value}</p>
        <p className="text-xs font-semibold text-zinc-500">{label}</p>
      </div>
    </div>
  )
}
