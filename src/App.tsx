import { HashRouter, Route, Routes } from 'react-router'
import { TabBar } from './components/TabBar'
import { ConfirmProvider } from './components/ui/ConfirmProvider'
import { useBackupReminder } from './features/backup/useBackupReminder'
import { CelebrationProvider } from './features/celebration/CelebrationProvider'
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
          <Route path="*" element={<SessionPage />} />
        </Routes>
      </main>
      <TabBar moreBadge={due} />
    </>
  )
}
