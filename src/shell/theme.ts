/**
 * Thème de Muscu : Automatique (suit le téléphone), Clair ou Sombre.
 *
 * Repris de l'ancien Muscu. La classe `dark` posée sur <html> bascule les
 * variables de couleur des trois sections (src/styles/index.css et
 * src/apps/nutrition/index.css). Un script en ligne dans index.html applique
 * le même choix avant le premier rendu : pas de flash blanc au démarrage.
 */

import { useEffect, useState } from 'react';

export type ThemePref = 'auto' | 'clair' | 'sombre';

const KEY = 'muscu:theme';
const EVENT = 'muscu-theme';
const media = (): MediaQueryList | null =>
  typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

export function readThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'clair' || v === 'sombre' || v === 'auto') return v;
  } catch {
    /* mode privé */
  }
  return 'auto';
}

export function isDark(pref: ThemePref = readThemePref()): boolean {
  if (pref === 'sombre') return true;
  if (pref === 'clair') return false;
  return media()?.matches ?? false;
}

function apply(): void {
  document.documentElement.classList.toggle('dark', isDark());
  window.dispatchEvent(new Event(EVENT));
}

export function setThemePref(pref: ThemePref): void {
  try {
    localStorage.setItem(KEY, pref);
  } catch {
    /* mode privé : le choix vaut pour cette visite */
  }
  apply();
}

/** À appeler une fois au démarrage : suit le réglage du téléphone en mode Automatique. */
export function initTheme(): void {
  apply();
  media()?.addEventListener('change', () => {
    if (readThemePref() === 'auto') apply();
  });
}

/** Réglage choisi et thème réellement affiché, tenus à jour. */
export function useTheme(): { pref: ThemePref; dark: boolean; setPref: (p: ThemePref) => void } {
  const [state, setState] = useState(() => ({ pref: readThemePref(), dark: isDark() }));
  useEffect(() => {
    const sync = () => setState({ pref: readThemePref(), dark: isDark() });
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return { ...state, setPref: setThemePref };
}
