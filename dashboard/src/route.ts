import { useEffect, useState } from 'react';

export type PageId =
  | 'accueil'
  | 'progression'
  | 'muscles'
  | 'historique'
  | 'nutrition'
  | 'croisement'
  | 'programmes'
  | 'bilan'
  | 'reglages';
const PAGES: PageId[] = ['accueil', 'progression', 'muscles', 'historique', 'nutrition', 'croisement', 'programmes', 'bilan', 'reglages'];

/** Le second segment de l'adresse (#/progression/<id>) : l'element a ouvrir sur la page. */
export function hashParam(): string | null {
  const id = location.hash.replace(/^#\/?/, '').split('/')[1];
  return id ? decodeURIComponent(id) : null;
}

/** Suit le second segment de l'adresse, y compris quand on reste sur la meme page. */
export function useHashParam(): string | null {
  const [p, setP] = useState(hashParam);
  useEffect(() => {
    const on = () => setP(hashParam());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return p;
}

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
