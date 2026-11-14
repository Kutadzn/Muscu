import { describe, expect, it } from 'vitest'
import { at, session, set } from '../testUtils'
import type { Exercise } from '../types'
import { usageByMuscleGroup } from './usage'

const ex = (id: number, name: string, muscleGroup: Exercise['muscleGroup']): Exercise => ({
  id,
  name,
  muscleGroup,
  kind: 'weighted',
  isCustom: false,
  archived: false,
})

const exercises = new Map<number, Exercise>([
  [1, ex(1, 'Développé couché', 'pecs')],
  [2, ex(2, 'Dips', 'triceps')],
  [3, ex(3, 'Pec fly', 'pecs')],
  [4, ex(4, 'Squat', 'jambes')],
])

describe('usageByMuscleGroup', () => {
  const sessions = [
    session(1, at(2026, 11, 1), { 1: [set(10, 40)], 2: [set(8, 0)] }),
    session(2, at(2026, 11, 8), { 1: [set(10, 42.5)] }),
    session(3, at(2026, 11, 10), { 3: [set(12, 15)] }),
  ]
  const result = usageByMuscleGroup(sessions, exercises)

  it("regroupe par partie du corps, dans l'ordre habituel, sans les groupes vides", () => {
    expect(result.map((g) => g.group)).toEqual(['pecs', 'triceps'])
  })

  it('trie les exercices du plus récent au plus ancien et compte les séances', () => {
    const pecs = result[0]?.items ?? []
    expect(pecs.map((u) => u.exercise.name)).toEqual(['Pec fly', 'Développé couché'])
    expect(pecs.find((u) => u.exercise.id === 1)?.count).toBe(2)
  })

  it('ignore la séance en cours', () => {
    const active = { ...session(3, at(2026, 11, 9), { 4: [set(5, 100)] }), status: 'active' as const }
    expect(usageByMuscleGroup([active], exercises)).toEqual([])
  })
})
