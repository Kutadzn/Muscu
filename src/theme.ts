import { useSyncExternalStore } from 'react'

/**
 * Thème de l'app : « Automatique » suit le réglage du téléphone, « Clair » et « Sombre »
 * l'imposent. Le choix est un réglage de l'appareil, gardé dans localStorage : il se lit
 * de façon synchrone, avant le premier affichage (voir le script dans index.html),
 * donc pas de flash blanc au démarrage en mode sombre.
 */
export type ThemePref = 'auto' | 'light' | 'dark'
export type Theme = 'light' | 'dark'

/** Clé partagée avec le script de démarrage de index.html. */
export const THEME_KEY = 'muscu.theme'

/** Couleur de fond de chaque thème : barre d'état du téléphone (meta theme-color). */
const BAR_COLOR: Record<Theme, string> = { light: '#f2f2f7', dark: '#000000' }

/** Thème réellement affiché pour une préférence donnée. */
export function resolveTheme(pref: ThemePref, systemDark: boolean): Theme {
  if (pref === 'auto') return systemDark ? 'dark' : 'light'
  return pref
}

/** Lit une valeur stockée en tolérant n'importe quoi (stockage vide, bloqué, valeur inconnue). */
export function parseThemePref(raw: string | null): ThemePref {
  return raw === 'light' || raw === 'dark' ? raw : 'auto'
}

function readPref(): ThemePref {
  try {
    return parseThemePref(localStorage.getItem(THEME_KEY))
  } catch {
    return 'auto' // navigation privée, stockage bloqué…
  }
}

const systemQuery = () => window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()
let current: ThemePref = 'auto'

/** Pose data-theme sur <html> et accorde la couleur de la barre d'état du téléphone. */
function apply(): void {
  const theme = resolveTheme(current, systemQuery().matches)
  document.documentElement.dataset.theme = theme
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.removeAttribute('media') // une seule couleur : celle du thème affiché
    meta.content = BAR_COLOR[theme]
  }
}

/** À appeler une fois au démarrage. Suit les changements du réglage système en mode Automatique. */
export function installTheme(): void {
  current = readPref()
  apply()
  systemQuery().addEventListener('change', () => {
    if (current === 'auto') apply()
  })
}

export function setThemePref(pref: ThemePref): void {
  current = pref
  try {
    if (pref === 'auto') localStorage.removeItem(THEME_KEY)
    else localStorage.setItem(THEME_KEY, pref)
  } catch {
    /* non mémorisé (stockage bloqué) : le choix vaut quand même pour cette visite */
  }
  apply()
  listeners.forEach((l) => l())
}

/** Préférence courante, pour l'écran des réglages (se met à jour quand elle change). */
export function useThemePref(): ThemePref {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    () => current,
  )
}
