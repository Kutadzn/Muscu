import { Link, useParams } from 'react-router'
import { MuscleTile } from '../../components/MuscleChip'
import { List, ListRow, Section } from '../../components/ui/List'
import { PageHeader } from '../../components/ui/PageHeader'
import { card } from '../../components/ui/styles'
import { summarizeSets } from '../../domain/calc/lastPerformance'
import { formatDateLong } from '../../domain/format'
import { useExerciseMaps, useSession } from '../../hooks/useData'
import { useRecordsBySession } from '../../hooks/useRecordsBySession'
import { RecordList } from './RecordList'
import { SessionStats } from './SessionStats'

/** Résumé affiché juste après avoir terminé une séance. */
export function SessionSummaryPage() {
  const id = Number(useParams().id)
  const session = useSession(id)
  const { byId, kinds } = useExerciseMaps()
  const records = useRecordsBySession().get(id) ?? []

  if (session === undefined) return null
  if (session === null) return <PageHeader title="Séance introuvable" back backTo="/" />

  return (
    <>
      <PageHeader title="Séance terminée" subtitle={`${session.programName ?? 'Séance libre'} · ${formatDateLong(session.startedAt)}`} />
      <div className="flex flex-col gap-8 px-4">
        <SessionStats session={session} kinds={kinds} records={records} />
        <RecordList records={records} byId={byId} />

        <Section title="Exercices">
          <List inset={64}>
            {session.exercises.map((e) => {
              const ex = byId.get(e.exerciseId)
              return (
                <ListRow
                  key={e.uid}
                  leading={ex ? <MuscleTile group={ex.muscleGroup} size={36} /> : undefined}
                  title={ex?.name ?? 'Exercice supprimé'}
                  subtitle={<span className="tabular">{summarizeSets(e.sets, ex?.kind ?? 'weighted')}</span>}
                />
              )
            })}
          </List>
        </Section>

        {session.note && (
          <Section title="Note">
            <p className={`${card} whitespace-pre-wrap text-body`}>{session.note}</p>
          </Section>
        )}

        <div className="flex flex-col items-center gap-2">
          <Link
            to="/"
            className="tinted flex h-14 w-full items-center justify-center rounded-full bg-accent text-headline text-white transition-transform duration-150 active:scale-[0.97]"
          >
            Terminé
          </Link>
          <Link to={`/historique/${session.id}`} className="flex h-11 items-center px-4 text-headline text-accent active:opacity-50">
            Voir dans l'historique
          </Link>
        </div>
      </div>
    </>
  )
}
