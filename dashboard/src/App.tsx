import { lazy, Suspense, useEffect, useState } from 'react';
import { Garden } from '~/components/Garden';
import { SearchPalette } from '~/components/SearchPalette';
import { Sidebar, SIDEBAR_W, SIDEBAR_W_COLLAPSED } from '~/components/Sidebar';
import { PrefsProvider, usePrefs } from '~/prefs';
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
const BilanPage = lazy(() => import('~/pages/BilanPage'));
const ReglagesPage = lazy(() => import('~/pages/ReglagesPage'));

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
    case 'bilan':
      return <BilanPage />;
    case 'reglages':
      return <ReglagesPage />;
    default:
      return <AccueilPage />;
  }
}

function Shell() {
  const { status, data, error, reload } = useData();
  const { collapsed } = usePrefs();
  const [page, setPage] = useRoute();
  const [search, setSearch] = useState(false);

  // Ctrl K (ou Cmd K) ouvre la recherche, de n'importe ou.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearch((s) => !s);
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);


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
        loadedAt={data.loadedAt}
        live={!data.demo}
        onReload={() => void reload()}
        onSearch={() => setSearch(true)}
      />
      <main
        className="min-h-full transition-[padding] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] print:!pl-0"
        style={{ paddingLeft: (collapsed ? SIDEBAR_W_COLLAPSED : SIDEBAR_W) + 20 }}
      >
        <Suspense fallback={null}>
          <Page id={page} />
        </Suspense>
      </main>
      {search && <SearchPalette onClose={() => setSearch(false)} />}
    </>
  );
}

export default function App() {
  useGlassGlint();
  return (
    <PrefsProvider>
      <DataProvider>
        <Garden />
        <Shell />
      </DataProvider>
    </PrefsProvider>
  );
}
