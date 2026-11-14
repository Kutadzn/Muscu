import { describe, expect, it } from 'vitest'
import { at, session, set } from '../testUtils'
import type { ExerciseKind } from '../types'
import { computeRecords, emptyRecords, findBrokenRecords, recordsBySession, statsForSets } from './records'

describe('statsForSets', () => {
  it('calcule poids max, 1RM, volume et reps max sur les séries de travail', () => {
    const stats = statsForSets([set(10, 40), set(6, 50), set(15, 20, { warmup: true })], 'weighted')
    expect(stats).toEqual({ maxWeight: 50, best1RM: 60, bestVolume: 700, maxReps: 10 })
  })

  it('renvoie des null sans série de travail', () => {
    expect(statsForSets([set(10, 40, { done: false })], 'weighted')).toEqual(emptyRecords())
  })

  it("ne calcule pas de 1RM pour le poids du corps, et ignore un lest nul", () => {
    expect(statsForSets([set(8, 0), set(10, 0)], 'bodyweight')).toEqual({
      maxWeight: null,
      best1RM: null,
      bestVolume: 18,
      maxReps: 10,
    })
  })
})

describe('computeRecords', () => {
  it('garde la meilleure valeur de chaque type, toutes séances confondues', () => {
    const sessions = [
      session(1, at(2026, 11, 1), { 1: [set(10, 40), set(10, 40), set(10, 40)] }), // volume 1200
      session(2, at(2026, 11, 8), { 1: [set(5, 50)] }), // poids max 50, 1RM 58,3
    ]
    expect(computeRecords(sessions, 1, 'weighted')).toEqual({
      maxWeight: 50,
      best1RM: 58.3,
      bestVolume: 1200,
      maxReps: 10,
    })
  })

  it('ignore la séance en cours', () => {
    const active = { ...session(1, at(2026, 11, 1), { 1: [set(10, 100)] }), status: 'active' as const }
    expect(computeRecords([active], 1, 'weighted')).toEqual(emptyRecords())
  })
})

describe('findBrokenRecords', () => {
  it('signale seulement les records strictement battus', () => {
    const previous = { maxWeight: 50, best1RM: 58.3, bestVolume: 1200, maxReps: 10 }
    const current = { maxWeight: 52.5, best1RM: 58.3, bestVolume: 1000, maxReps: 12 }
    expect(findBrokenRecords(1, previous, current, 'weighted')).toEqual([
      { exerciseId: 1, type: 'maxWeight', previous: 50, value: 52.5 },
    ])
  })

  it("ne signale rien la toute première fois (rien à battre)", () => {
    const current = { maxWeight: 40, best1RM: 53.3, bestVolume: 400, maxReps: 10 }
    expect(findBrokenRecords(1, emptyRecords(), current, 'weighted')).toEqual([])
  })
})

describe('recordsBySession', () => {
  it("rejoue l'historique dans l'ordre chronologique, même si la liste est désordonnée", () => {
    const kinds = new Map<number, ExerciseKind>([[1, 'weighted']])
    const s1 = session(1, at(2026, 11, 1), { 1: [set(10, 40)] })
    const s2 = session(2, at(2026, 11, 4), { 1: [set(10, 42.5)] })
    const s3 = session(3, at(2026, 11, 8), { 1: [set(10, 40)] })
    const result = recordsBySession([s3, s1, s2], kinds)

    expect(result.get(1)).toEqual([])
    expect(result.get(2)?.map((r) => r.type)).toEqual(['maxWeight', 'best1RM', 'bestVolume'])
    expect(result.get(3)).toEqual([])
  })
})
