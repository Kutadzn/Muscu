import { useEffect, useState } from 'react';

export type PageId = 'accueil' | 'progression' | 'muscles' | 'historique' | 'nutrition' | 'croisement' | 'programmes';
const PAGES: PageId[] = ['accueil', 'progression', 'muscles', 'historique', 'nutrition', 'croisement', 'programmes'];

/** Routage par le hash (#/progression) : une adresse par page, sans serveur a configurer. */
function read(): PageId {
  const p = location.hash.replace(/^#\/?/, '').split('/')[0] as PageId;
  return PAGES.includes(p) ? p : 'accueil';
}

export function useRoute(): [PageId, (p: PageId) => void] {
  const [page, setPage] = useState<PageId>(read);
  useEffect(() => {
    const on = () => {
      setPage(read());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return [page, (p) => (location.hash = `/${p}`)];
}
