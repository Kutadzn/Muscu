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
 * window.innerHeight. Mais en app installee (ecran d'accueil), iOS renvoie une
 * hauteur amputee de la barre d'etat (62 pt sur un iPhone a Dynamic Island) :
 * la tab bar flottait alors au-dessus d'une bande vide. En plein ecran il n'y a
 * aucune barre a eviter : on prend toute la hauteur de l'ecran.
 */
const standalone =
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  window.matchMedia('(display-mode: standalone)').matches;

function syncViewportHeight(): void {
  let h = window.innerHeight;
  if (standalone) {
    // screen.* reste en portrait sur iOS : on choisit le cote selon l'orientation.
    const landscape = window.innerWidth > window.innerHeight;
    const screenH = landscape
      ? Math.min(screen.width, screen.height)
      : Math.max(screen.width, screen.height);
    // Ecart modeste = la barre d'etat oubliee. Ecart franc = clavier ouvert : on le suit.
    if (screenH - h < 120) h = Math.max(h, screenH);
  }
  document.documentElement.style.setProperty('--vh', `${h}px`);
}
syncViewportHeight();
window.addEventListener('resize', syncViewportHeight);
window.addEventListener('orientationchange', syncViewportHeight);
// iOS peut corriger sa hauteur juste apres le lancement, sans evenement resize.
window.addEventListener('pageshow', syncViewportHeight);
window.setTimeout(syncViewportHeight, 400);

primeAudio();
initTheme();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <AuthGate>
      <Root />
    </AuthGate>
  </StrictMode>,
);
