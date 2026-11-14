import type { ExerciseKind, MuscleGroup } from './types'

export interface MuscleGroupInfo {
  label: string
  /** Couleur principale, réutilisée partout (bordures, pastilles, courbes, calendrier). */
  color: string
  emoji: string
}

/** L'ordre de ce tableau est l'ordre d'affichage dans toute l'app. */
export const MUSCLE_GROUPS: readonly MuscleGroup[] = [
  'pecs',
  'dos',
  'epaules',
  'biceps',
  'triceps',
  'jambes',
  'abdos',
]

/**
 * Les couleurs sont des valeurs hexadécimales (et pas des classes Tailwind) car elles
 * sont choisies dynamiquement : Tailwind ne génère que les classes écrites en dur dans le code.
 */
export const MUSCLE_GROUP_INFO: Record<MuscleGroup, MuscleGroupInfo> = {
  pecs: { label: 'Pecs', color: '#f43f5e', emoji: '🛡️' },
  dos: { label: 'Dos', color: '#0ea5e9', emoji: '🦅' },
  epaules: { label: 'Épaules', color: '#f97316', emoji: '🏔️' },
  biceps: { label: 'Biceps', color: '#8b5cf6', emoji: '💪' },
  triceps: { label: 'Triceps', color: '#d946ef', emoji: '🦾' },
  jambes: { label: 'Jambes', color: '#10b981', emoji: '🦵' },
  abdos: { label: 'Abdos', color: '#eab308', emoji: '🍫' },
}

export const EXERCISE_KIND_LABEL: Record<ExerciseKind, string> = {
  weighted: 'Avec charge',
  bodyweight: 'Poids du corps',
  timed: 'Durée',
}
