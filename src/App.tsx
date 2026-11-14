import { HashRouter, Route, Routes } from 'react-router'
import { TabBar } from './components/TabBar'
import { ConfirmProvider } from './components/ui/ConfirmProvider'
import { BackupPage } from './features/backup/BackupPage'
import { useBackupReminder } from './features/backup/useBackupReminder'
import { CelebrationProvider } from './features/celebration/CelebrationProvider'
import { ExerciseLibraryPage } from './features/exercises/ExerciseLibraryPage'
import { HistoryPage } from './features/history/HistoryPage'
import { SessionDetailPage } from './features/history/SessionDetailPage'
import { BodyPage } from './features/more/BodyPage'
import { CalendarPage } from './features/more/CalendarPage'
import { MorePage } from './features/more/MorePage'
import { ProgramEditPage } from './features/programs/ProgramEditPage'
import { ProgramsPage } from './features/programs/ProgramsPage'
import { ExerciseProgressPage } from './features/progress/ExerciseProgressPage'
import { ProgressPage } from './features/progress/ProgressPage'
import { RestTimerProvider } from './features/restTimer/RestTimerProvider'
import { SessionPage } from './features/session/SessionPage'
import { SessionSummaryPage } from './features/session/SessionSummaryPage'

/**
 * HashRouter : les URL ressemblent à `/#/historique`. Le serveur ne voit que `/`,
 * donc pas besoin de configuration de réécriture d'URL sur GitHub Pages.
 *
 * Les « Providers » mettent à disposition de toute l'app : la fenêtre de confirmation,
 * l'animation de record et le minuteur de repos.
 */
export default function App() {
  return (
    <HashRouter>
      <ConfirmProvider>
        <CelebrationProvider>
          <RestTimerProvider>
            <Layout />
          </RestTimerProvider>
        </CelebrationProvider>
      </ConfirmProvider>
    </HashRouter>
  )
}

function Layout() {
  const { due } = useBackupReminder()
  return (
    <>
      {/* pb-40 : laisse de la place pour la barre d'onglets et le minuteur de repos */}
      <main className="mx-auto min-h-dvh max-w-xl pb-40">
        <Routes>
          <Route path="/" element={<SessionPage />} />
          <Route path="/seance/resume/:id" element={<SessionSummaryPage />} />
          <Route path="/programmes" element={<ProgramsPage />} />
          <Route path="/programmes/:id" element={<ProgramEditPage />} />
          <Route path="/progres" element={<ProgressPage />} />
          <Route path="/progres/:exerciseId" element={<ExerciseProgressPage />} />
          <Route path="/historique" element={<HistoryPage />} />
          <Route path="/historique/:id" element={<SessionDetailPage />} />
          <Route path="/plus" element={<MorePage />} />
          <Route path="/plus/poids" element={<BodyPage />} />
          <Route path="/plus/calendrier" element={<CalendarPage />} />
          <Route path="/plus/exercices" element={<ExerciseLibraryPage />} />
          <Route path="/plus/sauvegarde" element={<BackupPage />} />
          <Route path="*" element={<SessionPage />} />
        </Routes>
      </main>
      <TabBar moreBadge={due} />
    </>
  )
}
