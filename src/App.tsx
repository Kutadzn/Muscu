/**
 * Shell de l'application.
 *
 * Routage par HASH et non par chemin. Raison heritee de MacroTrack : en PWA
 * installee sur iOS, changer de CHEMIN fait croire au systeme qu'on quitte
 * l'app, qui ouvre alors un mini-navigateur Safari par-dessus. Le hash garde
 * le chemin constant. Ne pas repasser en BrowserRouter sans avoir verifie ce
 * comportement en standalone.
 */

import { Suspense, lazy, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Dock, LiquidTabBar } from './shell/LiquidTabBar';
import { useScrollRestoration } from './ui/useScrollRestoration';
import { useWakeLock } from './lib/wakeLock';
import { useSessionScreen } from './shell/sessionScreen';
import { BarChart3, Dumbbell, History, Play, User } from 'lucide-react';
import { exerciseRepo, recordRepo } from './services/repositories';
import { useWorkoutStore } from './features/workout/workoutStore';
import SessionPage from './features/workout/SessionPage';

/**
 * Seance est l'ecran d'arrivee : lui seul part avec le premier chargement.
 * Les autres pages arrivent en morceaux separes, prechargees des que l'app
 * est au repos (voir plus bas) pour que changer d'onglet reste instantane.
 * Mesure (CPU x4, 1,6 Mb/s, 7 chargements a froid) : bloc initial 561 -> 438 Ko,
 * LCP median 1940 -> 1744 ms.
 */
const pages = {
  profil: () => import('./features/profile/ProfilePage'),
  reglages: () => import('./features/profile/SettingsPage'),
  historique: () => import('./features/history/HistoryPage'),
  seanceFaite: () => import('./features/history/WorkoutDetailPage'),
  editeur: () => import('./features/routines/RoutineEditorPage'),
  routine: () => import('./features/routines/RoutineDetailPage'),
  exercices: () => import('./features/exercises/ExercisesPage'),
  exercice: () => import('./features/exercises/ExerciseDetailPage'),
  analyse: () => import('./features/analysis/AnalysisPage'),
};
const ProfilePage = lazy(pages.profil);
const SettingsPage = lazy(pages.reglages);
const HistoryPage = lazy(pages.historique);
const WorkoutDetailPage = lazy(pages.seanceFaite);
const RoutineEditorPage = lazy(pages.editeur);
const RoutineDetailPage = lazy(pages.routine);
const ExercisesPage = lazy(pages.exercices);
const ExerciseDetailPage = lazy(pages.exercice);
const AnalysisPage = lazy(pages.analyse);
import RestTimerBar from './features/workout/RestTimerBar';
import MiniSessionBar from './features/workout/MiniSessionBar';
import { ToastHost } from './ui/Toast';
import IOSInstallPrompt from './features/onboarding/IOSInstallPrompt';
import WhatsNew from './features/onboarding/WhatsNew';

const TABS = [
  { to: '/profil', label: 'Profil', Icon: User },
  { to: '/historique', label: 'Historique', Icon: History },
  { to: '/seance', label: 'Séance', Icon: Play },
  { to: '/exercices', label: 'Exercices', Icon: Dumbbell },
  { to: '/analyse', label: 'Analyse', Icon: BarChart3 },
];

export default function App() {
  const hydrate = useWorkoutStore((s) => s.hydrate);
  const hasActiveWorkout = useWorkoutStore((s) => s.workout !== null);
  useWakeLock(hasActiveWorkout);
  const minimized = useWorkoutStore((s) => s.minimized);
  const [ready, setReady] = useState(false);

  const location = useLocation();

  // La coque retire son selecteur de section quand la seance occupe l'ecran.
  const sessionOnScreen = hasActiveWorkout && !minimized && location.pathname.startsWith('/seance');
  useEffect(() => {
    useSessionScreen.setState({ visible: sessionOnScreen });
  }, [sessionOnScreen]);
  useEffect(() => () => useSessionScreen.setState({ visible: false }), []);

  // C'est le <main> qui defile, pas la fenetre : la restauration de position
  // doit donc s'appliquer a lui explicitement. On passe par un etat plutot que
  // par un ref pour que le hook se declenche au moment ou l'element apparait,
  // apres l'ecran de chargement ci-dessous.
  const [mainEl, setMainEl] = useState<HTMLElement | null>(null);
  useScrollRestoration(mainEl);

  useEffect(() => {
    // Seed puis reprise de la seance interrompue, dans cet ordre : la seance
    // reference des exercices qui doivent exister avant d'etre affiches.
    void (async () => {
      await exerciseRepo.seedIfNeeded();
      // Les records sont une vue DERIVEE de l'historique, pas une seconde
      // source de verite. On les reconstruit au demarrage plutot que de leur
      // faire confiance : c'est ce qui repare les bases ou d'anciennes
      // suppressions ont laisse des records sans seance derriere eux, et ce
      // qui garantit qu'aucun chemin futur ne pourra les faire diverger.
      // Un parcours lineaire de l'historique, avant meme le premier rendu.
      await recordRepo.recompute();
      await hydrate();
      setReady(true);
    })();
  }, [hydrate]);

  // Prechargement des autres pages une fois l'ecran affiche, au repos.
  useEffect(() => {
    if (!ready) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    idle(() => {
      for (const load of Object.values(pages)) void load();
    });
  }, [ready]);

  if (!ready) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="font-display text-[15px] font-bold text-ink-3">Muscu</p>
      </div>
    );
  }

  return (
    // Hauteur et bord haut opaque (contre le flou d'iOS 26) : fournis par la
    // coque Muscu (src/shell/Root.tsx), qui pose le selecteur de section au-dessus.
    <div className="relative flex h-full flex-col">
      <main ref={setMainEl} className="scroll-area flex-1" style={{ paddingBottom: 'var(--dock-h, 0px)' }}>
        {/* La cle sur le chemin fait rejouer l'animation a chaque changement
            d'ecran : le contenu monte legerement en apparaissant, ce qui donne
            une direction au changement au lieu d'un remplacement sec. */}
        <div key={location.pathname} className="min-h-full animate-page-in">
        <Suspense fallback={null}>
        <Routes location={location}>
          <Route path="/" element={<Navigate to="/seance" replace />} />
          <Route path="/profil" element={<ProfilePage />} />
          <Route path="/profil/reglages" element={<SettingsPage />} />
          <Route path="/historique" element={<HistoryPage />} />
          <Route path="/historique/:workoutId" element={<WorkoutDetailPage />} />
          <Route path="/seance" element={<SessionPage />} />
          {/* « nouvelle » va directement a l'editeur : il n'y a rien a
              consulter sur une routine qui n'existe pas encore. */}
          <Route path="/routines/nouvelle" element={<RoutineEditorPage />} />
          <Route path="/routines/:routineId" element={<RoutineDetailPage />} />
          <Route path="/routines/:routineId/modifier" element={<RoutineEditorPage />} />
          <Route path="/exercices" element={<ExercisesPage />} />
          <Route path="/exercices/:exerciseId" element={<ExerciseDetailPage />} />
          <Route path="/analyse" element={<AnalysisPage />} />
          <Route path="*" element={<Navigate to="/seance" replace />} />
        </Routes>
        </Suspense>
        </div>
      </main>

      {/* Invitation a installer l'app, Safari iOS seulement. */}
      <IOSInstallPrompt />

      {/* Nouveautes depuis la derniere visite, une fois, jamais en meme temps
          que l'invitation a installer. */}
      <WhatsNew />

      {/* Bas d'ecran flottant, par-dessus le contenu. Seance repliee AU-DESSUS
          du chrono de repos, qui garde ainsi sa place exacte contre les onglets :
          c'est lui qu'on vise sans regarder, entre deux series. Le chrono vit
          ici, dans le shell, pour rester visible d'un onglet a l'autre. */}
      <ToastHost />

      <Dock>
        <div className="lg-dock-card">
          <MiniSessionBar />
          <RestTimerBar />
        </div>
        <LiquidTabBar
          tabs={TABS.map((t) => ({ ...t, dot: t.to === '/seance' && hasActiveWorkout }))}
          fallback={2}
        />
      </Dock>
    </div>
  );
}
