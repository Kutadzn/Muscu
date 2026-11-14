/**
 * Mise en forme des nombres, durées et dates, en français.
 * `Intl` (fourni par le navigateur) gère les virgules décimales, les espaces fines, etc.
 */

const numberFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

/** Espace insécable : évite qu'un retour à la ligne sépare « 40 » de « kg ». */
const NBSP = ' '

/** 42.5 → « 42,5 » ; 1250 → « 1 250 » (avec espace fine insécable). */
export function formatNumber(n: number): string {
  return numberFormatter.format(n)
}

export function formatKg(n: number): string {
  return `${formatNumber(n)}${NBSP}kg`
}

/** Arrondi au 0,5 le plus proche (précision de saisie des poids). */
export function roundToHalf(n: number): number {
  return Math.round(n * 2) / 2
}

/**
 * Lit un nombre tapé au clavier, en acceptant la virgule française.
 * @returns le nombre, ou `null` si la saisie n'est pas un nombre positif ou nul.
 */
export function parseDecimal(input: string): number | null {
  const normalized = input.trim().replace(',', '.')
  if (normalized === '' || !/^\d*\.?\d*$/.test(normalized)) return null
  const n = Number(normalized)
  return Number.isFinite(n) ? n : null
}

/** Durée d'une séance : « 45 min », « 1 h 05 ». */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.round(ms / 60_000))
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  if (h === 0) return `${m}${NBSP}min`
  return `${h}${NBSP}h${NBSP}${String(m).padStart(2, '0')}`
}

/** Chronomètre : 75 000 ms → « 1:15 », 3 725 000 ms → « 1:02:05 ». */
export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** Durée d'un exercice chronométré : « 45 s », « 1 min 30 ». */
export function formatSeconds(seconds: number): string {
  if (seconds < 60) return `${seconds}${NBSP}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s === 0 ? `${m}${NBSP}min` : `${m}${NBSP}min${NBSP}${String(s).padStart(2, '0')}`
}

/**
 * Date locale au format AAAA-MM-JJ.
 * On n'utilise pas `toISOString()` car elle convertit en UTC : à 23 h en France,
 * on obtiendrait la date du lendemain… ou de la veille selon le sens.
 */
export function toISODate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Inverse de `toISODate` : « 2026-11-14 » → Date à minuit, heure locale. */
export function parseISODate(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** « samedi 14 novembre » (l'année est ajoutée si ce n'est pas l'année en cours). */
export function formatDateLong(ts: number, now: number = Date.now()): string {
  const date = new Date(ts)
  const sameYear = date.getFullYear() === new Date(now).getFullYear()
  return date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

/** « 14 nov. » */
export function formatDateShort(ts: number): string {
  return new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

/** « 18:05 » */
export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

/** « aujourd'hui », « hier », « il y a 3 jours », puis la date courte. */
export function formatRelativeDay(ts: number, now: number = Date.now()): string {
  const startOfDay = (t: number) => {
    const d = new Date(t)
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  }
  // Math.round absorbe les jours de 23 h / 25 h des changements d'heure.
  const days = Math.round((startOfDay(now) - startOfDay(ts)) / 86_400_000)
  if (days === 0) return "aujourd'hui"
  if (days === 1) return 'hier'
  if (days > 1 && days < 7) return `il y a ${days} jours`
  return formatDateShort(ts)
}

/** Mise au pluriel simple : plural(3, 'séance') → « 3 séances ». */
export function plural(n: number, word: string, pluralWord = `${word}s`): string {
  return `${n} ${n > 1 ? pluralWord : word}`
}
