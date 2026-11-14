import { describe, expect, it } from 'vitest'
import { set } from '../testUtils'
import { DEFAULT_REPS, prefillNextSet, prefillSets } from './prefill'

const fresh = (reps: number, weight: number) => ({ reps, weight, done: false, warmup: false })

describe('prefillNextSet', () => {
  it('recopie la série précédente de la séance en cours', () => {
    expect(prefillNextSet([set(8, 45)], [set(10, 40)])).toEqual(fresh(8, 45))
  })

  it('sinon reprend la dernière fois', () => {
    expect(prefillNextSet([], [set(10, 40), set(8, 40)])).toEqual(fresh(10, 40))
  })

  it('sinon part du bas de la fourchette visée, à vide', () => {
    expect(prefillNextSet([], null, 8)).toEqual(fresh(8, 0))
    expect(prefillNextSet([], null)).toEqual(fresh(DEFAULT_REPS, 0))
  })
})

describe('prefillSets', () => {
  it('prépare autant de séries que la dernière fois, au même rang', () => {
    expect(prefillSets([set(10, 40), set(8, 42.5)])).toEqual([fresh(10, 40), fresh(8, 42.5)])
  })

  it('respecte le nombre de séries du programme et complète avec la dernière valeur', () => {
    expect(prefillSets([set(10, 40), set(9, 40)], { sets: 4, repMin: 8 })).toEqual([
      fresh(10, 40),
      fresh(9, 40),
      fresh(9, 40),
      fresh(9, 40),
    ])
  })

  it("prépare une série vide pour un exercice jamais fait", () => {
    expect(prefillSets(null)).toEqual([fresh(DEFAULT_REPS, 0)])
    expect(prefillSets(null, { sets: 3, repMin: 12 })).toHaveLength(3)
  })
})
