import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/geist/index.css';
import './styles/tokens.css';
import App from './App';

/*
 * Un onglet reste ouvert pendant une mise a jour du site : il demande alors
 * d'anciens fichiers qui n'existent plus. Feuille de style absente ou morceau
 * de page introuvable : on recharge une fois pour prendre la version en ligne.
 */
function reloadOnce() {
  const key = 'dashboard:reloaded';
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  location.reload();
}
window.addEventListener('vite:preloadError', (e) => {
  e.preventDefault();
  reloadOnce();
});
if (!getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()) reloadOnce();
else setTimeout(() => sessionStorage.removeItem('dashboard:reloaded'), 10_000);

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
