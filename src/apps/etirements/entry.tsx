/**
 * Point d'entrée de la section Étirements (reprise de StretchTrack, AGPL-3.0,
 * Antoine Nicolas). Chargée à la demande par la coque Muscu (src/shell/Root.tsx).
 *
 * Reprend ce que faisait le main.tsx d'origine, à part la mesure du viewport,
 * déjà faite par le main.tsx de Muscu.
 */

import { HashRouter } from 'react-router-dom';
import App from './App';
import { primeAudio, setSilentBypass } from './lib/feedback';
import { isIOS } from './lib/platform';
import { useStore } from './store/store';

primeAudio();

/**
 * Sur iPhone, passer outre le bouton silence met en pause la musique d'une
 * autre app : on ne le demande que pendant une seance, jamais a l'ouverture.
 */
if (isIOS) {
  const sync = (s: ReturnType<typeof useStore.getState>) =>
    setSilentBypass(s.session !== null && s.settings.sound && s.settings.ignoreSilentSwitch);
  sync(useStore.getState());
  useStore.subscribe(sync);
}

export default function EtirementsSection() {
  return (
    <HashRouter>
      <App />
    </HashRouter>
  );
}
