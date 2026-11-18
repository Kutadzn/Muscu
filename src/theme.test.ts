import { describe, expect, it } from 'vitest'
import { parseThemePref, resolveTheme } from './theme'

describe('resolveTheme', () => {
  it('suit le téléphone en mode automatique', () => {
    expect(resolveTheme('auto', true)).toBe('dark')
    expect(resolveTheme('auto', false)).toBe('light')
  })

  it('impose le thème choisi, quel que soit le réglage du téléphone', () => {
    expect(resolveTheme('dark', false)).toBe('dark')
    expect(resolveTheme('light', true)).toBe('light')
  })
})

describe('parseThemePref', () => {
  it('revient à « automatique » pour une valeur absente ou inconnue', () => {
    expect(parseThemePref(null)).toBe('auto')
    expect(parseThemePref('violet')).toBe('auto')
    expect(parseThemePref('dark')).toBe('dark')
  })
})
