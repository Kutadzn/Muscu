import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Root from './shell/Root';
import AuthGate from './sync/AuthGate';
import { initTheme } from './shell/theme';
import { primeAudio } from './services/feedback';
// Polices servies par l'app elle-meme (hors ligne, aucun appel a Google Fonts).
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './styles/index.css';
import './shell/liquid/liquid.css';

/**
 * Hauteur reelle du viewport.
 *
 * Dans Safari, 100vh compte la barre d'URL retractile et deborde : on mesure
 * window.innerHeight et on la publie dans --vh.
 *
 * En app installee (ecran d'accueil), c'est l'inverse : iOS annonce une hauteur
 * trop courte (innerHeight, 100dvh, 100%) et ne donne tout l'ecran a l'app que
 * si la page demande 100vh. La feuille de style s'en charge
 * (@media display-mode: standalone) : ici, on ne touche alors a rien.
 */
const standalone =
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  window.matchMedia('(display-mode: standalone)').matches;

function syncViewportHeight(): void {
  document.documentElement.style.setProperty('--vh', `${window.innerHeight}px`);
}
if (!standalone) {
  syncViewportHeight();
  window.addEventListener('resize', syncViewportHeight);
  window.addEventListener('orientationchange', syncViewportHeight);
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
