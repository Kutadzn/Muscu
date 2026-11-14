import { describe, expect, it } from 'vitest'
import { at, session, set } from '../testUtils'
import { findLastPerformance, summarizeSets } from './lastPerformance'

describe('summarizeSets', () => {
  it('« 3×10 à 40 kg » quand tout est identique', () => {
    expect(summarizeSets([set(10, 40), set(10, 40), set(10, 40)], 'weighted')).toBe('3×10 à 40 kg')
  })

  it('liste les reps quand seul le poids est constant', () => {
    expect(summarizeSets([set(10, 40), set(10, 40), set(8, 40)], 'weighted')).toBe('10-10-8 à 40 kg')
  })

  it('détaille chaque série quand les poids changent', () => {
    expect(summarizeSets([set(10, 40), set(8, 42.5)], 'weighted')).toBe('10×40, 8×42,5 kg')
  })

  it('gère le poids du corps, avec ou sans lest', () => {
    expect(summarizeSets([set(8, 0), set(8, 0)], 'bodyweight')).toBe('2×8')
    expect(summarizeSets([set(6, 10)], 'bodyweight')).toBe('1×6 lest 10 kg')
  })

  it('affiche des secondes pour un exercice chronométré', () => {
    expect(summarizeSets([set(45, 0), set(45, 0)], 'timed')).toBe('2×45 s')
  })

  it("ignore l'échauffement et renvoie une chaîne vide sans série de travail", () => {
    expect(summarizeSets([set(12, 20, { warmup: true }), set(10, 40)], 'weighted')).toBe('1×10 à 40 kg')
    expect(summarizeSets([], 'weighted')).toBe('')
  })
})

describe('findLastPerformance', () => {
  const sessions = [
    session(1, at(2026, 11, 1), { 1: [set(10, 40)] }),
    session(2, at(2026, 11, 8), { 1: [set(10, 42.5)], 2: [set(12, 10)] }),
    session(3, at(2026, 11, 10), { 2: [set(12, 12)] }),
  ]

  it("trouve la séance la plus récente contenant l'exercice", () => {
    expect(findLastPerformance(sessions, 1)?.sessionId).toBe(2)
    expect(findLastPerformance(sessions, 2)?.sessionId).toBe(3)
  })

  it('peut exclure une séance (celle en cours de consultation)', () => {
    expect(findLastPerformance(sessions, 2, 3)?.sessionId).toBe(2)
  })

  it("renvoie null pour un exercice jamais fait", () => {
    expect(findLastPerformance(sessions, 99)).toBeNull()
  })
})
