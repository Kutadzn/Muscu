import type { SetEntry } from '../../domain/types'

/**
 * Libellés des séries : [É, 1, 2, 3] pour un échauffement suivi de 3 séries de travail.
 * Les séries d'échauffement s'affichent « É » et ne sont pas numérotées.
 */
export function setLabels(sets: readonly SetEntry[]): string[] {
  const labels: string[] = []
  let n = 0
  for (const s of sets) labels.push(s.warmup ? 'É' : String(++n))
  return labels
}
