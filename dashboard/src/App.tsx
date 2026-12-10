import { lazy, Suspense, useEffect, useState } from 'react';
import { Garden } from '~/components/Garden';
import { Sidebar } from '~/components/Sidebar';
import { DataProvider, useData } from '~/data/DataProvider';
import { AccueilPage } from '~/pages/AccueilPage';
import { LoginPage, StatusPage } from '~/pages/LoginPage';
import { useRoute, type PageId } from '~/route';

const ProgressionPage = lazy(() => import('~/pages/ProgressionPage'));
const HistoriquePage = lazy(() => import('~/pages/HistoriquePage'));
const NutritionPage = lazy(() => import('~/pages/NutritionPage'));
const ProgrammesPage = lazy(() => import('~/pages/ProgrammesPage'));
const MusclesPage = lazy(() => import('~/pages/MusclesPage'));
const CroisementPage = lazy(() => import('~/pages/CroisementPage'));

function readDark(): boolean {
  return document.documentElement.classList.contains('dark');
}

/** L'eclat du verre suit le pointeur : on donne sa position au panneau survole. */
function useGlassGlint() {
  useEffect(() => {
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = (e.target as Element | null)?.closest?.('.glass') as HTMLElement | null;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('pointermove', onMove);
    };
  }, []);
}

function Page({ id }: { id: PageId }) {
  switch (id) {
    case 'progression':
      return <ProgressionPage />;
    case 'historique':
      return <HistoriquePage />;
    case 'nutrition':
      return <NutritionPage />;
    case 'programmes':
      return <ProgrammesPage />;
    case 'muscles':
      return <MusclesPage />;
    case 'croisement':
      return <CroisementPage />;
    default:
      return <AccueilPage />;
  }
}

function Shell({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }) {
  const { status, data, error, signOut, reload } = useData();
  const [page, setPage] = useRoute();

  if (status === 'unconfigured')
    return (
      <StatusPage title="Compte non configuré">
        Il manque l’adresse du projet Supabase (VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY) dans les réglages du
        site.
      </StatusPage>
    );
  if (status === 'signed-out') return <LoginPage />;
  if (status === 'loading') return <StatusPage title="Chargement de tes données…" />;
  if (status === 'error' || !data)
    return (
      <StatusPage title="Lecture impossible">
        <p>{error ?? 'Les données n’ont pas pu être lues.'}</p>
        <button type="button" onClick={() => void reload()} className="pill mt-6">
          Réessayer
        </button>
      </StatusPage>
    );

  return (
    <>
      <Sidebar
        page={page}
        onPage={setPage}
        dark={dark}
        onToggleTheme={onToggleTheme}
        loadedAt={data.loadedAt}
        onReload={() => void reload()}
        onSignOut={data.demo ? null : () => void signOut()}
      />
      <main className="min-h-full pl-[256px]">
        <Suspense fallback={null}>
          <Page id={page} />
        </Suspense>
      </main>
    </>
  );
}

export default function App() {
  const [dark, setDark] = useState(readDark);
  useGlassGlint();

  const toggleTheme = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('dashboard:theme', next ? 'sombre' : 'clair');
    } catch {
      /* mode prive */
    }
    setDark(next);
  };

  return (
    <DataProvider>
      <Garden dark={dark} />
      <Shell dark={dark} onToggleTheme={toggleTheme} />
    </DataProvider>
  );
}
