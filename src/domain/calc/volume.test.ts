import { describe, expect, it } from 'vitest'
import { at, session, set } from '../testUtils'
import type { ExerciseKind } from '../types'
import { countWorkingSets, isWorkingSet, sessionTonnage, setsVolume } from './volume'

describe('isWorkingSet', () => {
  it("exclut les séries non validées, l'échauffement et les séries à 0 rep", () => {
    expect(isWorkingSet(set(10, 40))).toBe(true)
    expect(isWorkingSet(set(10, 40, { done: false }))).toBe(false)
    expect(isWorkingSet(set(10, 20, { warmup: true }))).toBe(false)
    expect(isWorkingSet(set(0, 40))).toBe(false)
  })
})

describe('setsVolume', () => {
  const sets = [set(10, 40), set(8, 45), set(12, 20, { warmup: true })]

  it('additionne reps × kg pour un exercice avec charge', () => {
    expect(setsVolume(sets, 'weighted')).toBe(10 * 40 + 8 * 45)
  })

  it('compte les reps pour le poids du corps et les secondes pour la durée', () => {
    expect(setsVolume(sets, 'bodyweight')).toBe(18)
    expect(setsVolume([set(45, 0), set(30, 0)], 'timed')).toBe(75)
  })
})

describe('sessionTonnage', () => {
  it('ne compte que les exercices avec charge', () => {
    const s = session(1, at(2026, 11, 14), {
      1: [set(10, 40), set(10, 40)], // développé couché
      2: [set(12, 0)], // tractions
      3: [set(60, 0)], // gainage
    })
    const kinds = new Map<number, ExerciseKind>([
      [1, 'weighted'],
      [2, 'bodyweight'],
      [3, 'timed'],
    ])
    expect(sessionTonnage(s, kinds)).toBe(800)
    expect(countWorkingSets(s)).toBe(4)
  })
})
