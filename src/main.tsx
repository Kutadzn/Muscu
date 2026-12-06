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

primeAudio();
initTheme();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <AuthGate>
      <Root />
    </AuthGate>
  </StrictMode>,
);
