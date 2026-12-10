import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Root from './shell/Root';
import AuthGate from './sync/AuthGate';
import { initTheme } from './shell/theme';
import { primeAudio } from './services/feedback';
// Polices servies par l'app elle-meme (hors ligne, aucun appel a Google Fonts).
// Jeu « latin » seul : il couvre le francais (é, œ, €, ’, ×). Les jeux
// cyrillique, grec, vietnamien et latin etendu gonflaient le precache.
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './styles/index.css';
import './shell/liquid/liquid.css';

/**
 * Hauteur reelle du viewport.
 *
 * 100vh compte la barre d'URL retractile de Safari mobile et deborde donc de
 * l'ecran, ce qui pousse la tab bar sous le pli. On mesure la vraie hauteur et
 * on la republie en variable CSS. (En app installee sur iPhone, la bonne hauteur
 * depend du style de barre d'etat : voir index.html.)
 */
function syncViewportHeight(): void {
  document.documentElement.style.setProperty('--vh', `${window.innerHeight}px`);
}
syncViewportHeight();
window.addEventListener('resize', syncViewportHeight);
window.addEventListener('orientationchange', syncViewportHeight);

/**
 * Mise a jour sans attendre.
 *
 * Le service worker sert d'abord la version en cache, installe la nouvelle en
 * fond et ne l'affiche qu'au lancement suivant : apres une mise en ligne, on
 * restait une ouverture en retard. Des que la nouvelle version prend la main,
 * on recharge : tout de suite si l'app vient de s'ouvrir, sinon au prochain
 * retour dans l'app (jamais en pleine saisie de serie).
 */
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  const openedAt = Date.now();
  let reloading = false;
  const reload = (): void => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (Date.now() - openedAt < 15000) {
      reload();
      return;
    }
    const onVisible = (): void => {
      if (document.visibilityState === 'visible') reload();
    };
    document.addEventListener('visibilitychange', onVisible);
  });
  // iOS ne cherche pas toujours de mise a jour en revenant dans l'app : on demande.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void navigator.serviceWorker.getRegistration().then((r) => r?.update());
    }
  });
}

primeAudio();
initTheme();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <AuthGate>
      <Root />
    </AuthGate>
  </StrictMode>,
);
