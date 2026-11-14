/**
 * Grille d'un mois pour le calendrier : un tableau de semaines (lundi → dimanche),
 * chaque case contenant une Date ou `null` pour les jours hors du mois.
 *
 * Exemple pour novembre 2026 (le 1er est un dimanche) :
 *   [null, null, null, null, null, null, 1]
 *   [2, 3, 4, 5, 6, 7, 8] …
 */
export function monthGrid(year: number, month: number): (Date | null)[][] {
  const first = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate() // jour 0 du mois suivant = dernier jour
  const offset = (first.getDay() + 6) % 7 // nb de cases vides avant le 1er (semaine commençant lundi)

  const cells: (Date | null)[] = Array.from({ length: offset }, () => null)
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(year, month, day))
  while (cells.length % 7 !== 0) cells.push(null)

  const weeks: (Date | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}
