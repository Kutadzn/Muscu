/**
 * Nombre de reps au-delà duquel on ne calcule plus de 1RM estimé :
 * la formule d'Epley devient très imprécise sur les séries longues.
 */
export const MAX_REPS_FOR_1RM = 12

/**
 * 1RM estimé (charge maximale théorique sur une seule répétition), formule d'Epley :
 *
 *     1RM = poids × (1 + reps / 30)
 *
 * Exemple : 10 reps à 40 kg → 40 × (1 + 10/30) ≈ 53,3 kg.
 * Pour 1 rep, on renvoie le poids lui-même (c'est un vrai 1RM, pas une estimation).
 *
 * @returns le 1RM arrondi à 0,1 kg, ou `null` si le calcul n'a pas de sens.
 */
export function epley1RM(weight: number, reps: number): number | null {
  if (weight <= 0 || reps < 1 || reps > MAX_REPS_FOR_1RM) return null
  if (reps === 1) return weight
  return Math.round(weight * (1 + reps / 30) * 10) / 10
}
