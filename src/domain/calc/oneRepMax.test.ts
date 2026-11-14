import { describe, expect, it } from 'vitest'
import { epley1RM } from './oneRepMax'

describe('epley1RM', () => {
  it('applique la formule poids × (1 + reps/30)', () => {
    expect(epley1RM(40, 10)).toBe(53.3)
    expect(epley1RM(100, 5)).toBe(116.7)
  })

  it('renvoie le poids lui-même pour 1 rep', () => {
    expect(epley1RM(80, 1)).toBe(80)
  })

  it("renvoie null quand l'estimation n'a pas de sens", () => {
    expect(epley1RM(0, 10)).toBeNull() // pas de charge
    expect(epley1RM(50, 0)).toBeNull() // pas de rep
    expect(epley1RM(30, 15)).toBeNull() // trop de reps : formule imprécise
  })

  it('accepte encore 12 reps', () => {
    expect(epley1RM(30, 12)).toBe(42)
  })
})
