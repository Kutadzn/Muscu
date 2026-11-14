import type { Exercise, ExerciseKind, MuscleGroup } from '../domain/types'

type SeedRow = [name: string, kind: ExerciseKind]

/** Exercices de base proposés au premier lancement, classés par groupe musculaire. */
const SEED: Record<MuscleGroup, SeedRow[]> = {
  pecs: [
    ['Développé couché', 'weighted'],
    ['Développé incliné haltères', 'weighted'],
    ['Développé couché haltères', 'weighted'],
    ['Écarté à la poulie', 'weighted'],
    ['Pec deck', 'weighted'],
    ['Pompes', 'bodyweight'],
  ],
  dos: [
    ['Tractions', 'bodyweight'],
    ['Tirage vertical', 'weighted'],
    ['Tirage horizontal poulie', 'weighted'],
    ['Rowing barre', 'weighted'],
    ['Rowing haltère', 'weighted'],
    ['Soulevé de terre', 'weighted'],
  ],
  epaules: [
    ['Développé militaire', 'weighted'],
    ['Développé haltères assis', 'weighted'],
    ['Élévations latérales', 'weighted'],
    ['Oiseau', 'weighted'],
    ['Face pull', 'weighted'],
  ],
  biceps: [
    ['Curl barre', 'weighted'],
    ['Curl haltères', 'weighted'],
    ['Curl marteau', 'weighted'],
    ['Curl pupitre', 'weighted'],
  ],
  triceps: [
    ['Dips', 'bodyweight'],
    ['Extension poulie haute', 'weighted'],
    ['Barre au front', 'weighted'],
    ['Extension nuque haltère', 'weighted'],
  ],
  jambes: [
    ['Squat', 'weighted'],
    ['Presse à cuisses', 'weighted'],
    ['Fentes haltères', 'weighted'],
    ['Leg extension', 'weighted'],
    ['Leg curl', 'weighted'],
    ['Soulevé de terre roumain', 'weighted'],
    ['Hip thrust', 'weighted'],
    ['Mollets debout', 'weighted'],
  ],
  abdos: [
    ['Crunch', 'bodyweight'],
    ['Relevés de jambes', 'bodyweight'],
    ['Crunch à la poulie', 'weighted'],
    ['Gainage', 'timed'],
    ['Gainage latéral', 'timed'],
  ],
}

/** Liste prête à insérer (sans id : Dexie les numérote automatiquement). */
export function seedExercises(): Omit<Exercise, 'id'>[] {
  return Object.entries(SEED).flatMap(([group, rows]) =>
    rows.map(([name, kind]) => ({
      name,
      kind,
      muscleGroup: group as MuscleGroup,
      isCustom: false,
      archived: false,
    })),
  )
}
