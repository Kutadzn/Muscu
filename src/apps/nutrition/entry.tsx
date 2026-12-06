/**
 * Point d'entrée de la section Nutrition (reprise de MacroTrack, AGPL-3.0,
 * Antoine Nicolas). Chargée à la demande par la coque Muscu (src/shell/Root.tsx).
 *
 * Ses styles sont confinés à `html.app-nutrition` (voir ./index.css) : la coque
 * pose cette classe tant que la section est affichée.
 */

import './index.css';
import { App } from './App';

export default function NutritionSection() {
  return <App />;
}
