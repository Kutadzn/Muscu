import { describe, expect, it } from 'vitest'
import { at } from '../testUtils'
import { countInMonth, startOfWeek, weekKey, weekStreak } from './streak'

describe('startOfWeek / weekKey', () => {
  it('ramène au lundi, y compris depuis un dimanche', () => {
    expect(weekKey(new Date(at(2026, 11, 14)))).toBe('2026-11-09') // samedi
    expect(weekKey(new Date(at(2026, 11, 15)))).toBe('2026-11-09') // dimanche
    expect(weekKey(new Date(at(2026, 11, 16)))).toBe('2026-11-16') // lundi
    expect(startOfWeek(new Date(at(2026, 11, 14))).getHours()).toBe(0)
  })

  it('traverse correctement un changement de mois et d’année', () => {
    expect(weekKey(new Date(at(2027, 1, 1)))).toBe('2026-12-28')
  })
})

describe('weekStreak', () => {
  const now = at(2026, 11, 14) // samedi

  it('compte les semaines consécutives avec au moins une séance', () => {
    const sessions = [at(2026, 11, 10), at(2026, 11, 12), at(2026, 11, 3), at(2026, 10, 27)]
    expect(weekStreak(sessions, now)).toBe(3)
  })

  it("ne casse pas la série si la semaine en cours n'a pas encore de séance", () => {
    expect(weekStreak([at(2026, 11, 5), at(2026, 10, 29)], now)).toBe(2)
  })

  it('s’arrête au premier trou', () => {
    expect(weekStreak([at(2026, 11, 12), at(2026, 10, 28)], now)).toBe(1)
  })

  it('vaut 0 sans séance récente', () => {
    expect(weekStreak([], now)).toBe(0)
    expect(weekStreak([at(2026, 10, 1)], now)).toBe(0)
  })

  it("reste juste à travers le passage à l'heure d'hiver (25 octobre 2026)", () => {
    const sessions = [at(2026, 10, 20), at(2026, 10, 27), at(2026, 11, 3)]
    expect(weekStreak(sessions, at(2026, 11, 4))).toBe(3)
  })
})

describe('countInMonth', () => {
  it('compte les séances du mois demandé', () => {
    const sessions = [at(2026, 11, 1), at(2026, 11, 30), at(2026, 10, 31), at(2025, 11, 5)]
    expect(countInMonth(sessions, 2026, 10)).toBe(2) // novembre = 10 (les mois commencent à 0)
  })
})
