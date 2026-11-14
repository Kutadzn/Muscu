import { describe, expect, it } from 'vitest'
import {
  formatClock,
  formatDuration,
  formatKg,
  formatRelativeDay,
  formatSeconds,
  parseDecimal,
  parseISODate,
  roundToHalf,
  toISODate,
} from './format'
import { at } from './testUtils'

describe('nombres', () => {
  it('formate les kg à la française', () => {
    expect(formatKg(42.5)).toBe('42,5 kg')
    expect(formatKg(40)).toBe('40 kg')
  })

  it('arrondit au 0,5 kg', () => {
    expect(roundToHalf(42.3)).toBe(42.5)
    expect(roundToHalf(42.2)).toBe(42)
  })

  it('lit les saisies avec virgule ou point', () => {
    expect(parseDecimal('42,5')).toBe(42.5)
    expect(parseDecimal(' 40 ')).toBe(40)
    expect(parseDecimal('abc')).toBeNull()
    expect(parseDecimal('')).toBeNull()
    expect(parseDecimal('-5')).toBeNull()
  })
})

describe('durées', () => {
  it('formate une durée de séance', () => {
    expect(formatDuration(45 * 60_000)).toBe('45 min')
    expect(formatDuration(65 * 60_000)).toBe('1 h 05')
  })

  it('formate un chrono', () => {
    expect(formatClock(75_000)).toBe('1:15')
    expect(formatClock(3_725_000)).toBe('1:02:05')
  })

  it('formate des secondes', () => {
    expect(formatSeconds(45)).toBe('45 s')
    expect(formatSeconds(90)).toBe('1 min 30')
    expect(formatSeconds(120)).toBe('2 min')
  })
})

describe('dates', () => {
  it('convertit en AAAA-MM-JJ en heure locale, aller-retour', () => {
    const d = new Date(2026, 0, 5, 23, 30)
    expect(toISODate(d)).toBe('2026-01-05')
    expect(parseISODate('2026-01-05').getDate()).toBe(5)
  })

  it('exprime les jours relatifs', () => {
    const now = at(2026, 11, 14, 9)
    expect(formatRelativeDay(at(2026, 11, 14, 8), now)).toBe("aujourd'hui")
    expect(formatRelativeDay(at(2026, 11, 13, 22), now)).toBe('hier')
    expect(formatRelativeDay(at(2026, 11, 10), now)).toBe('il y a 4 jours')
  })
})
