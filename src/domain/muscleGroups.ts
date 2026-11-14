import type { ExerciseKind, MuscleGroup } from './types'

export interface MuscleGroupInfo {
  label: string
  /** Couleur principale, réutilisée partout (bordures, pastilles, courbes, calendrier). */
  color: string
  /** Abréviation affichée dans les tuiles de couleur (identifie le groupe sans dépendre de la couleur). */
  short: string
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
 *
 * Palette vérifiée (luminosité homogène, voisins bien distincts en vision normale).
 * Sept teintes ne peuvent pas toutes rester distinctes pour un daltonien : c'est pourquoi
 * une couleur de groupe est TOUJOURS accompagnée de son nom (étiquette, titre, légende).
 */
export const MUSCLE_GROUP_INFO: Record<MuscleGroup, MuscleGroupInfo> = {
  pecs: { label: 'Pecs', color: '#e11d48', short: 'Pe' },
  dos: { label: 'Dos', color: '#2563eb', short: 'Do' },
  epaules: { label: 'Épaules', color: '#ea580c', short: 'Ép' },
  biceps: { label: 'Biceps', color: '#7c3aed', short: 'Bi' },
  triceps: { label: 'Triceps', color: '#db2777', short: 'Tr' },
  jambes: { label: 'Jambes', color: '#059669', short: 'Ja' },
  abdos: { label: 'Abdos', color: '#ca8a04', short: 'Ab' },
}

export const EXERCISE_KIND_LABEL: Record<ExerciseKind, string> = {
  weighted: 'Avec charge',
  bodyweight: 'Poids du corps',
  timed: 'Durée',
}
