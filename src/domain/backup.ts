import { MUSCLE_GROUPS } from './muscleGroups'
import type { BodyEntry, Exercise, ExerciseKind, MuscleGroup, Program, Session, Setting } from './types'

/**
 * Format du fichier de sauvegarde JSON. Le champ `version` permettra de faire évoluer
 * le format plus tard tout en sachant relire les anciennes sauvegardes.
 */
export const BACKUP_VERSION = 1

export interface BackupData {
  app: 'muscu'
  version: typeof BACKUP_VERSION
  exportedAt: number
  exercises: Exercise[]
  programs: Program[]
  sessions: Session[]
  bodyEntries: BodyEntry[]
  settings: Setting[]
}

export class BackupError extends Error {}

// ---------------------------------------------------------------------------
// Validation. Un fichier importé vient de l'extérieur : on ne peut pas faire
// confiance à son contenu. Ces « type guards » (fonctions `x is T`) vérifient la
// forme des données à l'exécution, et indiquent à TypeScript le type obtenu.
// ---------------------------------------------------------------------------

type Obj = Record<string, unknown>

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isBool = (v: unknown): v is boolean => typeof v === 'boolean'
const isOptNum = (v: unknown) => v === undefined || isNum(v)
const isOptStr = (v: unknown) => v === undefined || isStr(v)
const KINDS: readonly ExerciseKind[] = ['weighted', 'bodyweight', 'timed']

function isExercise(v: unknown): v is Exercise {
  return (
    isObj(v) && isNum(v.id) && isStr(v.name) &&
    MUSCLE_GROUPS.includes(v.muscleGroup as MuscleGroup) &&
    KINDS.includes(v.kind as ExerciseKind) && isBool(v.isCustom) && isBool(v.archived)
  )
}

function isProgram(v: unknown): v is Program {
  return (
    isObj(v) && isNum(v.id) && isStr(v.name) && isNum(v.position) && isNum(v.createdAt) &&
    Array.isArray(v.items) &&
    v.items.every((i) => isObj(i) && isStr(i.uid) && isNum(i.exerciseId) && isNum(i.sets) && isNum(i.repMin) && isNum(i.repMax))
  )
}

function isSession(v: unknown): v is Session {
  return (
    isObj(v) && isNum(v.id) && (v.status === 'active' || v.status === 'done') &&
    isNum(v.startedAt) && isOptNum(v.endedAt) && isStr(v.note) &&
    isOptNum(v.programId) && isOptStr(v.programName) &&
    Array.isArray(v.exerciseIds) && v.exerciseIds.every(isNum) &&
    Array.isArray(v.exercises) &&
    v.exercises.every(
      (e) =>
        isObj(e) && isStr(e.uid) && isNum(e.exerciseId) && Array.isArray(e.sets) &&
        e.sets.every((s) => isObj(s) && isNum(s.reps) && isNum(s.weight) && isBool(s.done) && isBool(s.warmup)),
    )
  )
}

function isBodyEntry(v: unknown): v is BodyEntry {
  return (
    isObj(v) && isNum(v.id) && isStr(v.date) && /^\d{4}-\d{2}-\d{2}$/.test(v.date) &&
    isOptNum(v.weightKg) && isOptNum(v.armCm) && isOptNum(v.chestCm) && isOptNum(v.waistCm)
  )
}

function isSetting(v: unknown): v is Setting {
  return isObj(v) && isStr(v.key) && (isNum(v.value) || isStr(v.value) || isBool(v.value))
}

/** Vérifie qu'un champ est un tableau dont chaque élément passe le test, sinon lève une erreur lisible. */
function arrayOf<T>(data: Obj, field: string, guard: (v: unknown) => v is T, label: string): T[] {
  const value = data[field]
  if (!Array.isArray(value)) throw new BackupError(`Fichier invalide : « ${field} » manquant.`)
  const badIndex = value.findIndex((v) => !guard(v))
  if (badIndex !== -1) throw new BackupError(`Fichier invalide : ${label} n°${badIndex + 1} mal formé(e).`)
  return value as T[]
}

/**
 * Valide le contenu d'un fichier de sauvegarde déjà passé par JSON.parse.
 * @throws BackupError avec un message en français si le fichier n'est pas valide.
 */
export function parseBackup(raw: unknown): BackupData {
  if (!isObj(raw) || raw.app !== 'muscu') {
    throw new BackupError("Ce fichier n'est pas une sauvegarde de l'app Muscu.")
  }
  if (raw.version !== BACKUP_VERSION) {
    throw new BackupError(`Version de sauvegarde non prise en charge (${String(raw.version)}).`)
  }
  return {
    app: 'muscu',
    version: BACKUP_VERSION,
    exportedAt: isNum(raw.exportedAt) ? raw.exportedAt : 0,
    exercises: arrayOf(raw, 'exercises', isExercise, 'exercice'),
    programs: arrayOf(raw, 'programs', isProgram, 'programme'),
    sessions: arrayOf(raw, 'sessions', isSession, 'séance'),
    bodyEntries: arrayOf(raw, 'bodyEntries', isBodyEntry, 'mesure'),
    settings: arrayOf(raw, 'settings', isSetting, 'réglage'),
  }
}
