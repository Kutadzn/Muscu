import { describe, expect, it } from 'vitest'
import { monthGrid } from './calendar'

describe('monthGrid', () => {
  it('commence la semaine le lundi et complète avec des cases vides', () => {
    const grid = monthGrid(2026, 10) // novembre 2026 : le 1er est un dimanche
    expect(grid[0]?.slice(0, 6)).toEqual([null, null, null, null, null, null])
    expect(grid[0]?.[6]?.getDate()).toBe(1)
    expect(grid.every((week) => week.length === 7)).toBe(true)
    expect(grid.flat().filter(Boolean)).toHaveLength(30)
  })

  it('gère les années bissextiles', () => {
    expect(monthGrid(2028, 1).flat().filter(Boolean)).toHaveLength(29)
  })
})
