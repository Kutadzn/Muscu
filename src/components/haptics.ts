/**
 * Retour haptique (vibration courte). Le Vibration API n'existe que sur Android :
 * sur iPhone l'appel ne fait rien, sans erreur.
 *
 * Règle Apple : réserver l'haptique aux moments qui comptent (valider, réussir,
 * changer de vue), et le déclencher sur la même image que le changement visuel.
 */
const PATTERNS = {
  /** Sélection, changement d'onglet */
  light: 8,
  /** Validation d'une série */
  medium: 14,
  /** Record battu */
  success: [12, 60, 24],
} satisfies Record<string, number | number[]>

export function haptic(kind: keyof typeof PATTERNS): void {
  navigator.vibrate?.(PATTERNS[kind])
}
