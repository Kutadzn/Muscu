/**
 * Types métier de l'application.
 * Ce fichier ne dépend de rien (ni React, ni Dexie) : c'est le vocabulaire commun
 * à toutes les couches.
 */

export type MuscleGroup = 'pecs' | 'dos' | 'epaules' | 'biceps' | 'triceps' | 'jambes' | 'abdos'

/**
 * Comment se mesure un exercice :
 * - `weighted`   : charge en kg × reps (développé couché, curl…)
 * - `bodyweight` : poids du corps ; le champ « poids » sert au lest éventuel (tractions, dips…)
 * - `timed`      : durée ; le champ « reps » contient des secondes (gainage…)
 */
export type ExerciseKind = 'weighted' | 'bodyweight' | 'timed'

export interface Exercise {
  id: number
  name: string
  muscleGroup: MuscleGroup
  kind: ExerciseKind
  /** true si créé par l'utilisateur (false pour la liste fournie au départ). */
  isCustom: boolean
  /** Un exercice déjà utilisé n'est jamais supprimé, il est archivé pour ne pas casser l'historique. */
  archived: boolean
}

/** Une ligne de programme : « Développé couché, 4 × 8-10 ». */
export interface ProgramItem {
  /** Identifiant local, stable, utilisé comme `key` React (un même exercice peut apparaître deux fois). */
  uid: string
  exerciseId: number
  sets: number
  repMin: number
  repMax: number
}

export interface Program {
  id: number
  name: string
  /** Ordre d'affichage dans la liste. */
  position: number
  items: ProgramItem[]
  createdAt: number
}

/** Une série. */
export interface SetEntry {
  reps: number
  /** En kg, au 0,5 près. Pour un exercice au poids du corps : le lest (0 = sans lest). */
  weight: number
  /** Série validée (bouton ✓). Les séries non validées ne comptent pas dans les stats. */
  done: boolean
  /** Série d'échauffement : exclue du volume et des records. */
  warmup: boolean
  completedAt?: number
}

export interface SessionExercise {
  uid: string
  exerciseId: number
  sets: SetEntry[]
  /** Objectif venant du programme (ex. 8-10 reps), s'il y en a un. */
  target?: { sets: number; repMin: number; repMax: number }
}

export type SessionStatus = 'active' | 'done'

export interface Session {
  id: number
  /** Une seule séance `active` à la fois : la séance en cours. */
  status: SessionStatus
  programId?: number
  /** Copie du nom du programme : reste lisible même si le programme est renommé/supprimé. */
  programName?: string
  /** Timestamps en millisecondes (Date.now()). */
  startedAt: number
  endedAt?: number
  note: string
  exercises: SessionExercise[]
  /**
   * Liste dénormalisée des exercices de la séance. Elle sert d'index « multi-valeurs »
   * dans Dexie pour retrouver vite toutes les séances contenant un exercice donné.
   */
  exerciseIds: number[]
}

export interface BodyEntry {
  id: number
  /** Date locale au format AAAA-MM-JJ (une seule entrée par jour). */
  date: string
  weightKg?: number
  armCm?: number
  chestCm?: number
  waistCm?: number
}

/** Réglages clé/valeur (date du dernier export, durée de repos…). */
export interface Setting {
  key: string
  value: number | string | boolean
}
