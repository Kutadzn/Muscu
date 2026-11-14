import { Link, useParams } from 'react-router'
import { MuscleDot } from '../../components/MuscleChip'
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
      <PageHeader title="Bien joué ! 🎉" subtitle={`${session.programName ?? 'Séance libre'} · ${formatDateLong(session.startedAt)}`} />
      <div className="flex flex-col gap-4 px-4 pb-6">
        {records.length > 0 && <div className="animate-pop text-center text-7xl">🏆</div>}
        <SessionStats session={session} kinds={kinds} records={records} />
        <RecordList records={records} byId={byId} />

        <section className={card}>
          <h2 className="mb-2 text-lg font-black">Exercices</h2>
          <ul className="flex flex-col gap-2">
            {session.exercises.map((e) => {
              const ex = byId.get(e.exerciseId)
              return (
                <li key={e.uid} className="flex items-center gap-2">
                  {ex && <MuscleDot group={ex.muscleGroup} />}
                  <span className="flex-1 font-semibold">{ex?.name ?? 'Exercice supprimé'}</span>
                  <span className="tabular text-sm text-zinc-500">{summarizeSets(e.sets, ex?.kind ?? 'weighted')}</span>
                </li>
              )
            })}
          </ul>
        </section>

        {session.note && <p className={`${card} whitespace-pre-wrap text-zinc-600 dark:text-zinc-300`}>📝 {session.note}</p>}

        <Link
          to="/"
          className="flex h-16 items-center justify-center rounded-3xl bg-accent text-xl font-bold text-white shadow-lg shadow-accent/30"
        >
          Retour à l'accueil
        </Link>
        <Link to={`/historique/${session.id}`} className="py-2 text-center font-semibold text-accent">
          Voir dans l'historique
        </Link>
      </div>
    </>
  )
}
