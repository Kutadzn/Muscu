/**
 * Coque de Muscu : un sélecteur de section en haut, et la section affichée dessous.
 *
 *  - Muscu       : le carnet d'entraînement (repris de GymTrack)
 *  - Santé       : suivi nutritionnel (repris de MacroTrack) et bilan santé
 *
 * Chaque section garde son propre routeur par hash, ses propres données (bases
 * IndexedDB et clés localStorage distinctes) et sa propre barre d'onglets en bas.
 * Une seule section est montée à la fois : le hash de l'URL lui appartient. En
 * changeant de section, on range son hash et on remet celui de la suivante, pour
 * revenir exactement à l'écran qu'on avait quitté.
 */

import { Suspense, lazy, useEffect, useLayoutEffect, useState, type ComponentType } from 'react';
import { HashRouter } from 'react-router-dom';
import { Dumbbell, HeartPulse, type LucideIcon } from 'lucide-react';
import GymApp from '../App';
import { useSessionScreen } from './sessionScreen';
import { cx } from '../ui/primitives';
import { useTheme } from './theme';

type Section = 'muscu' | 'nutrition';

// Le code de Santé se charge a part. On le precharge au repos des le
// demarrage : sans cela, le premier passage sur Santé restait plusieurs
// secondes sur un ecran vide, le temps de le telecharger et de l'evaluer.
const loadNutrition = () => import('@nutrition/entry');
const NutritionSection = lazy(loadNutrition);

function MuscuSection() {
  return (
    <HashRouter>
      <GymApp />
    </HashRouter>
  );
}

const SECTIONS: ReadonlyArray<{
  id: Section;
  label: string;
  Icon: LucideIcon;
  Component: ComponentType;
  /** Couleur de la section (icône du sélecteur), façon tuiles de l'ancien Muscu. */
  color: string;
  /** Fond de la section en clair : le haut de l'écran le prolonge (noir en sombre). */
  bg: string;
}> = [
  { id: 'muscu', label: 'Muscu', Icon: Dumbbell, Component: MuscuSection, color: '#0A84FF', bg: '#FFFFFF' },
  // Identifiant interne « nutrition » gardé : il nomme la classe CSS et les clés de stockage.
  { id: 'nutrition', label: 'Santé', Icon: HeartPulse, Component: NutritionSection, color: '#FF375F', bg: '#FFFFFF' },
];

const SECTION_KEY = 'muscu:section';
const hashKey = (s: Section) => `muscu:hash:${s}`;

function readSection(): Section {
  try {
    const v = localStorage.getItem(SECTION_KEY);
    if (SECTIONS.some((s) => s.id === v)) return v as Section;
  } catch {
    /* mode privé : on part sur Muscu */
  }
  return 'muscu';
}

/**
 * Hauteur de la bande opaque du haut : la zone de la barre d'état, plus 8 px.
 *
 * Depuis iOS 26, une app installée reçoit un flou dégradé sur le haut de la page
 * (« Liquid Glass ») qui brouillait les titres. WebKit ne le retire que s'il
 * trouve, au bord haut, un élément FIXE, pleine largeur, à fond OPAQUE, et il le
 * cherche 4 px à l'intérieur de l'écran, d'où les 8 px même quand l'encart vaut 0.
 * Pas de `pointer-events: none` : WebKit la trouve par un test de toucher.
 */
const TOP_EDGE = 'calc(env(safe-area-inset-top) + 8px)';
/** Hauteur du selecteur de section (34 + 2 x 3 de capsule, 2 + 6 de marges). */
const SWITCHER_H = 48;

export default function Root() {
  const [section, setSection] = useState<Section>(readSection);
  const current = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0]!;
  const { dark } = useTheme();
  const bg = dark ? '#000000' : current.bg;

  // Pendant une seance a l'ecran, le selecteur ne sert a rien et un toucher
  // malheureux changerait de section en pleine serie : on le retire.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    idle(() => void loadNutrition());
  }, []);

  const sessionOnScreen = useSessionScreen((s) => s.visible);
  const hideSections = section === 'muscu' && sessionOnScreen;

  // Avant le premier rendu peint : la classe confine les styles de Santé,
  // la couleur de thème colore la barre d'état.
  useLayoutEffect(() => {
    const html = document.documentElement;
    for (const s of SECTIONS) html.classList.toggle(`app-${s.id}`, s.id === section);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
  }, [section, bg]);

  const choose = (next: Section) => {
    if (next === section) return;
    try {
      localStorage.setItem(hashKey(section), window.location.hash);
      localStorage.setItem(SECTION_KEY, next);
    } catch {
      /* mode privé : on change quand même de section */
    }
    let nextHash = '#/';
    try {
      nextHash = localStorage.getItem(hashKey(next)) || '#/';
    } catch {
      /* idem */
    }
    // replaceState : le changement de section n'empile rien dans l'historique,
    // le bouton retour reste celui de la section.
    window.history.replaceState(null, '', nextHash);
    setSection(next);
  };

  const { Component } = current;

  return (
    <div
      className="flex flex-col"
      // 100 % et non innerHeight : en app installee, iOS 26 annonce une hauteur
      // trop courte, que la feuille de style corrige sur <html> (index.css).
      style={{ height: '100%', paddingTop: TOP_EDGE, backgroundColor: bg }}
    >
      {/* La bande opaque descend jusque sous le selecteur : le flou d'iOS 26
          deborde de la barre d'etat et brouillait le selecteur. */}
      <div
        aria-hidden
        className="fixed inset-x-0 top-0 z-[39]"
        style={{
          height: hideSections ? TOP_EDGE : `calc(${TOP_EDGE} + ${SWITCHER_H}px)`,
          backgroundColor: bg,
        }}
      />

      {!hideSections && (
      <nav
        aria-label="Sections"
        className="relative z-40 shrink-0 px-[16px] pb-[6px] pt-[2px]"
        style={{ height: SWITCHER_H }}
      >
        <div
          className="mx-auto flex max-w-[448px] rounded-pill p-[3px]"
          style={{ backgroundColor: dark ? 'rgba(118,118,128,.24)' : 'rgba(0,0,0,.05)' }}
        >
          {SECTIONS.map(({ id, label, Icon, color }) => {
            const active = id === section;
            return (
              <button
                key={id}
                type="button"
                onClick={() => choose(id)}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'pressable flex h-[34px] flex-1 items-center justify-center gap-[6px] rounded-pill font-display font-bold transition-colors duration-200',
                  active && 'shadow-[0_1px_3px_rgba(0,0,0,.12)]',
                )}
                // En ligne : la section Nutrition impose `button { font-size: 16px;
                // color: inherit }` (styles d'origine de MacroTrack), qui l'emporterait
                // sur des classes. Le selecteur doit rester identique partout.
                style={{
                  fontSize: 13,
                  color: active ? (dark ? '#FFFFFF' : '#1D1D1F') : dark ? '#98989F' : '#6E6E73',
                  backgroundColor: active ? (dark ? '#636366' : '#FFFFFF') : undefined,
                }}
              >
                <Icon size={15} strokeWidth={active ? 2.6 : 2.2} style={{ color: active ? color : undefined }} />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
      )}

      <div className="relative mx-auto min-h-0 w-full max-w-md flex-1">
        <Suspense fallback={<SectionLoading />}>
          <Component key={section} />
        </Suspense>
      </div>
    </div>
  );
}

/** Le temps que Santé finisse de charger, si on y va avant la fin du prechargement. */
function SectionLoading() {
  return (
    <div className="flex h-full items-center justify-center" role="status" aria-label="Chargement">
      <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-current border-t-transparent opacity-30" />
    </div>
  );
}
