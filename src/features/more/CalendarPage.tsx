import { CalendarDays, ChevronLeft, ChevronRight, Flame } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { MuscleDot } from '../../components/MuscleChip'
import { PageHeader } from '../../components/ui/PageHeader'
import { card } from '../../components/ui/styles'
import { monthGrid } from '../../domain/calc/calendar'
import { countInMonth, weekStreak } from '../../domain/calc/streak'
import { formatTime, toISODate } from '../../domain/format'
import { MUSCLE_GROUP_INFO, MUSCLE_GROUPS } from '../../domain/muscleGroups'
import type { MuscleGroup, Session } from '../../domain/types'
import { useDoneSessions, useExerciseMaps } from '../../hooks/useData'
import { useNow } from '../../hooks/useNow'

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

/** Calendrier mensuel : jours de séance colorés + stats de régularité. */
export function CalendarPage() {
  const sessions = useDoneSessions()
  const { byId } = useExerciseMaps()
  const now = useNow(60_000)
  const today = toISODate(new Date(now))
  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return { year: d.getFullYear(), month: d.getMonth() }
  })
  const [selected, setSelected] = useState<string | null>(null)

  /** Séances par jour (clé AAAA-MM-JJ). */
  const byDay = useMemo(() => {
    const map = new Map<string, Session[]>()
    for (const s of sessions ?? []) {
      const key = toISODate(new Date(s.startedAt))
      map.set(key, [...(map.get(key) ?? []), s])
    }
    return map
  }, [sessions])

  const groupsOf = (list: readonly Session[]): MuscleGroup[] => {
    const set = new Set(list.flatMap((s) => s.exerciseIds.map((id) => byId.get(id)?.muscleGroup)))
    return MUSCLE_GROUPS.filter((g) => set.has(g))
  }

  const dates = (sessions ?? []).map((s) => s.startedAt)
  const streak = weekStreak(dates, now)
  const monthCount = countInMonth(dates, cursor.year, cursor.month)
  const grid = monthGrid(cursor.year, cursor.month)
  const monthName = new Date(cursor.year, cursor.month, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

  const shift = (delta: number) => {
    const d = new Date(cursor.year, cursor.month + delta, 1)
    setCursor({ year: d.getFullYear(), month: d.getMonth() })
    setSelected(null)
  }

  const selectedSessions = selected ? (byDay.get(selected) ?? []) : []

  return (
    <>
      <PageHeader title="Calendrier" back backTo="/plus" />
      <div className="flex flex-col gap-4 px-4 pb-6">
        <div className="grid grid-cols-2 gap-3">
          <div className={`${card} flex items-center gap-3`}>
            <Flame className="text-zinc-500 dark:text-zinc-400" size={26} />
            <div>
              <p className="tabular text-3xl leading-none font-black">{streak}</p>
              <p className="text-xs font-semibold text-zinc-500">{streak > 1 ? 'semaines d’affilée' : 'semaine d’affilée'}</p>
            </div>
          </div>
          <div className={`${card} flex items-center gap-3`}>
            <CalendarDays className="text-zinc-500 dark:text-zinc-400" size={26} />
            <div>
              <p className="tabular text-3xl leading-none font-black">{monthCount}</p>
              <p className="text-xs font-semibold text-zinc-500">{monthCount > 1 ? 'séances ce mois' : 'séance ce mois'}</p>
            </div>
          </div>
        </div>

        <section className={card}>
          <div className="mb-3 flex items-center">
            <button type="button" aria-label="Mois précédent" onClick={() => shift(-1)} className="grid size-10 place-items-center rounded-full active:bg-white/50 dark:active:bg-white/10">
              <ChevronLeft />
            </button>
            <h2 className="flex-1 text-center text-lg font-black first-letter:uppercase">{monthName}</h2>
            <button type="button" aria-label="Mois suivant" onClick={() => shift(1)} className="grid size-10 place-items-center rounded-full active:bg-white/50 dark:active:bg-white/10">
              <ChevronRight />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-zinc-400">
            {WEEKDAYS.map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {grid.flat().map((day, i) => {
              if (!day) return <span key={i} />
              const key = toISODate(day)
              const list = byDay.get(key) ?? []
              const groups = groupsOf(list)
              const main = groups[0]
              const isToday = key === today
              return (
                <button
                  key={i}
                  type="button"
                  disabled={list.length === 0}
                  onClick={() => setSelected(selected === key ? null : key)}
                  aria-label={`${day.getDate()}${list.length ? ` : ${groups.map((g) => MUSCLE_GROUP_INFO[g].label).join(', ')}` : ''}`}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-bold transition ${
                    isToday ? 'ring-2 ring-accent' : ''
                  } ${selected === key ? 'scale-110' : ''} ${list.length ? 'text-white' : 'text-zinc-500'}`}
                  // Fond de la couleur du groupe principal du jour
                  style={main ? { backgroundColor: MUSCLE_GROUP_INFO[main].color } : undefined}
                >
                  {day.getDate()}
                  {groups.length > 1 && (
                    <span className="absolute bottom-1 flex gap-0.5">
                      {groups.slice(1, 4).map((g) => (
                        <span key={g} className="size-1.5 rounded-full bg-white/90" />
                      ))}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          <p className="mt-3 text-center text-xs text-zinc-400">Couleur = groupe principal · points = autres groupes. Touche un jour pour le détail.</p>
        </section>

        {selectedSessions.map((s) => (
          <Link key={s.id} to={`/historique/${s.id}`} className={`${card} animate-fade-in flex items-center gap-3`}>
            <div className="flex-1">
              <p className="font-black">{s.programName ?? 'Séance libre'}</p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-500">
                {formatTime(s.startedAt)}
                {groupsOf([s]).map((g) => (
                  <span key={g} className="inline-flex items-center gap-1">
                    <MuscleDot group={g} /> {MUSCLE_GROUP_INFO[g].label}
                  </span>
                ))}
              </p>
            </div>
            <ChevronRight className="text-zinc-400" />
          </Link>
        ))}
      </div>
    </>
  )
}
