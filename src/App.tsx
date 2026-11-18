import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router'
import { TabBar } from './components/TabBar'
import { ConfirmProvider } from './components/ui/ConfirmProvider'
import { BackupPage } from './features/backup/BackupPage'
import { useBackupReminder } from './features/backup/useBackupReminder'
import { CelebrationProvider } from './features/celebration/CelebrationProvider'
import { ExerciseLibraryPage } from './features/exercises/ExerciseLibraryPage'
import { HistoryPage } from './features/history/HistoryPage'
import { SessionDetailPage } from './features/history/SessionDetailPage'
import { CalendarPage } from './features/more/CalendarPage'
import { MorePage } from './features/more/MorePage'
import { ProgramEditPage } from './features/programs/ProgramEditPage'
import { ProgramsPage } from './features/programs/ProgramsPage'
import { ProgressPage } from './features/progress/ProgressPage'
import { RestTimerProvider } from './features/restTimer/RestTimerProvider'
import { SessionPage } from './features/session/SessionPage'
import { SessionSummaryPage } from './features/session/SessionSummaryPage'
import { Wallpaper } from './features/wallpaper/Wallpaper'

/*
 * Les écrans avec graphiques sont chargés à la demande (« lazy loading ») : la librairie
 * Recharts est lourde, inutile de la télécharger pour ouvrir l'écran de séance.
 */
const ExerciseProgressPage = lazy(() =>
  import('./features/progress/ExerciseProgressPage').then((m) => ({ default: m.ExerciseProgressPage })),
)
const BodyPage = lazy(() => import('./features/more/BodyPage').then((m) => ({ default: m.BodyPage })))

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
  const { pathname } = useLocation()

  // Nouvelle page : on repart du haut (sinon on arrive au milieu de la page suivante)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <Wallpaper />
      {/*
        pb-40 : laisse de la place pour la barre d'onglets et le minuteur de repos.
        key={pathname} : chaque page rejoue une entrée courte (fondu + 8 px), ce qui marque
        le changement de vue sans ralentir (220 ms, aucune chorégraphie).
      */}
      <main key={pathname} className="animate-page-in mx-auto min-h-dvh max-w-xl pb-40">
        <Suspense fallback={null}>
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
        </Suspense>
      </main>
      <TabBar moreBadge={due} />
    </>
  )
}
