import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadPhoto, storePhoto } from '~/scenes/photo';

/**
 * Reglages du tableau de bord, gardes dans ce navigateur : ils ne concernent
 * que l'affichage ici, rien n'est envoye au compte.
 */
export type Theme = 'auto' | 'clair' | 'sombre';

export interface Prefs {
  theme: Theme;
  collapsed: boolean;
  wallpaper: string;
  motion: boolean;
  textureOn: boolean;
  texture: string;
  /** Flou du fond d'ecran, 0 a 100 (50 = le flou d'origine des decors). */
  blur: number;
  /** Opacite de la texture, 0 a 100. */
  textureOpacity: number;
  /** Objectifs de force : id du mouvement -> 1RM vise (kg). */
  goals: Record<string, number>;
}

const DEFAULTS: Prefs = {
  theme: 'auto',
  collapsed: false,
  wallpaper: 'jardin',
  motion: true,
  textureOn: true,
  texture: 'trame',
  blur: 50,
  textureOpacity: 100,
  goals: {},
};

const KEY = 'dashboard:prefs';

function read(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    const theme = (localStorage.getItem('dashboard:theme') as Theme | null) ?? DEFAULTS.theme;
    const saved = (raw ? JSON.parse(raw) : {}) as Partial<Prefs> & { photoBlur?: boolean };
    // Ancien reglage « Flouter la photo » coupe : on part d'un fond net.
    if (saved.photoBlur === false && saved.blur === undefined) saved.blur = 0;
    delete saved.photoBlur;
    return { ...DEFAULTS, theme, ...saved };
  } catch {
    return DEFAULTS;
  }
}

interface PrefsCtx {
  prefs: Prefs;
  dark: boolean;
  /** Barre repliee pour de vrai : choix de l'utilisateur, ou ecran etroit (tablette). */
  collapsed: boolean;
  narrow: boolean;
  set: (patch: Partial<Prefs>) => void;
  /** La photo perso (data: URL), ou null. */
  photo: string | null;
  setPhoto: (url: string | null) => void;
}

const Ctx = createContext<PrefsCtx | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(read);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => setSystemDark(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const dark = prefs.theme === 'sombre' || (prefs.theme === 'auto' && systemDark);

  // Ecran etroit : la barre se replie d'elle-meme, sans toucher au reglage.
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 1100px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1100px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const collapsed = prefs.collapsed || narrow;
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const set = useCallback((patch: Partial<Prefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
        // Lu par theme-init.js avant le premier rendu, pour eviter un flash.
        localStorage.setItem('dashboard:theme', next.theme);
      } catch {
        /* mode prive : le reglage vaut pour cette visite */
      }
      return next;
    });
  }, []);

  const [photo, setPhotoState] = useState<string | null>(loadPhoto);
  const setPhoto = useCallback((url: string | null) => {
    storePhoto(url); // peut lever (stockage plein) : l'appelant l'affiche
    setPhotoState(url);
  }, []);

  const value = useMemo(
    () => ({ prefs, dark, collapsed, narrow, set, photo, setPhoto }),
    [prefs, dark, collapsed, narrow, set, photo, setPhoto],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): PrefsCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('usePrefs hors de PrefsProvider');
  return ctx;
}
