import { Play, Plus } from 'lucide-react'
import { useMemo } from 'react'
import { ProgramGlyph } from '../../components/ProgramGlyph'
import { Button } from '../../components/ui/Button'
import { List, ListRow, Section } from '../../components/ui/List'
import { PageHeader } from '../../components/ui/PageHeader'
import { SkeletonList } from '../../components/ui/Skeleton'
import { startSession } from '../../data/sessionsRepo'
import { countInMonth, weekStreak } from '../../domain/calc/streak'
import { formatDateLong, formatRelativeDay, plural } from '../../domain/format'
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
      <PageHeader title="Séance" subtitle={<span className="first-letter:uppercase">{formatDateLong(nowTs, nowTs)}</span>} />
      <div className="flex flex-col gap-8 px-4">
        <BackupReminder />

        {/* Régularité : deux chiffres côte à côte dans une même surface */}
        <div className="surface grid grid-cols-2 rounded-[22px]">
          <Figure value={stats.streak} label={stats.streak > 1 ? 'semaines d’affilée' : 'semaine d’affilée'} />
          <Figure value={stats.thisMonth} label={stats.thisMonth > 1 ? 'séances ce mois-ci' : 'séance ce mois-ci'} divider />
        </div>

        <Button size="xl" block onClick={() => void startSession()}>
          Commencer une séance libre
        </Button>

        <Section title="Programmes" footer={programs && programs.length > 0 ? 'Touche un programme pour lancer la séance.' : undefined}>
          {programs === undefined ? (
            <SkeletonList rows={2} />
          ) : (
            <List inset={programs.length > 0 ? 64 : 16}>
              {programs.length === 0 && (
                <ListRow
                  to="/programmes"
                  leading={<Plus size={20} className="text-accent" aria-hidden />}
                  title={<span className="text-accent">Créer mon premier programme</span>}
                />
              )}
              {programs.map((p) => {
                const last = lastByProgram.get(p.id)
                return (
                  <ListRow
                    key={p.id}
                    onClick={p.items.length > 0 ? () => void startSession(p) : undefined}
                    leading={<ProgramGlyph groups={groupsOf(p)} />}
                    title={<span className="font-semibold">{p.name}</span>}
                    subtitle={
                      p.items.length === 0
                        ? 'Programme vide'
                        : `${plural(p.items.length, 'exercice')}${last !== undefined ? ` · ${formatRelativeDay(last, nowTs)}` : ''}`
                    }
                    trailing={
                      p.items.length > 0 && (
                        <span className="grid size-9 place-items-center rounded-full bg-accent text-white" aria-hidden>
                          <Play size={15} fill="currentColor" className="ml-0.5" />
                        </span>
                      )
                    }
                  />
                )
              })}
            </List>
          )}
        </Section>
      </div>
    </>
  )
}

/** Un grand chiffre arrondi et son libellé. */
function Figure({ value, label, divider = false }: { value: number; label: string; divider?: boolean }) {
  return (
    <div className={`px-5 py-4 ${divider ? 'border-l-[0.5px] border-separator' : ''}`}>
      <p className="tabular font-rounded text-title-1 leading-none">{value}</p>
      <p className="mt-1.5 text-footnote text-label-2">{label}</p>
    </div>
  )
}
