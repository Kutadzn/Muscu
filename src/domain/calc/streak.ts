import { toISODate } from '../format'

/**
 * Lundi 00:00 (heure locale) de la semaine contenant `date`.
 * getDay() renvoie 0 pour dimanche, 1 pour lundi… d'où le calcul (jour + 6) % 7
 * qui donne le nombre de jours écoulés depuis lundi.
 */
export function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

/** Clé unique d'une semaine : la date de son lundi, ex. « 2026-11-09 ». */
export function weekKey(date: Date): string {
  return toISODate(startOfWeek(date))
}

/**
 * Nombre de semaines d'affilée (lundi → dimanche) avec au moins une séance.
 *
 * La semaine en cours n'est pas encore finie : si elle n'a pas (encore) de séance,
 * la série n'est pas cassée pour autant, on compte à partir de la semaine précédente.
 */
export function weekStreak(sessionTimestamps: readonly number[], now: number): number {
  const weeks = new Set(sessionTimestamps.map((t) => weekKey(new Date(t))))
  const cursor = startOfWeek(new Date(now))
  if (!weeks.has(toISODate(cursor))) cursor.setDate(cursor.getDate() - 7)

  let streak = 0
  // setDate(-7) plutôt que « - 7 × 24 h » : reste juste lors des changements d'heure.
  while (weeks.has(toISODate(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 7)
  }
  return streak
}

/** Nombre de séances dans un mois donné (`month` de 0 à 11, comme Date). */
export function countInMonth(sessionTimestamps: readonly number[], year: number, month: number): number {
  return sessionTimestamps.filter((t) => {
    const d = new Date(t)
    return d.getFullYear() === year && d.getMonth() === month
  }).length
}
