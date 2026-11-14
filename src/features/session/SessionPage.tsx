import { useActiveSession } from '../../hooks/useData'
import { ActiveSession } from './ActiveSession'
import { SessionStart } from './SessionStart'

/**
 * Onglet « Séance » : affiche la séance en cours s'il y en a une, sinon l'écran de démarrage.
 * La séance en cours étant enregistrée en base à chaque tap, elle réapparaît telle quelle
 * après un rechargement ou une fermeture de l'app.
 */
export function SessionPage() {
  const active = useActiveSession()
  if (active === undefined) return null // premier chargement (quelques millisecondes)
  return active ? <ActiveSession session={active} /> : <SessionStart />
}
