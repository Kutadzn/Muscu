import { describe, expect, it } from 'vitest'
import { displacementPixels, roundedRectSdf } from './displacementMap'

describe('roundedRectSdf', () => {
  it('est négative dedans, nulle sur le bord, positive dehors', () => {
    expect(roundedRectSdf(50, 20, 100, 40, 10)).toBe(-20) // centre : 20 px du bord haut/bas
    expect(roundedRectSdf(0, 20, 100, 40, 10)).toBe(0) // milieu du bord gauche
    expect(roundedRectSdf(-5, 20, 100, 40, 10)).toBe(5)
  })

  it('arrondit les coins', () => {
    // Le coin exact (0,0) est hors d'un rectangle arrondi de rayon 10
    expect(roundedRectSdf(0, 0, 100, 40, 10)).toBeGreaterThan(0)
  })
})

describe('displacementPixels', () => {
  const W = 100
  const H = 40
  const map = displacementPixels(W, H, 20, 12)
  const at = (x: number, y: number) => {
    const i = (y * W + x) * 4
    return { r: map[i], g: map[i + 1] }
  }

  it('ne déplace rien au cœur de la plaque (128 = neutre)', () => {
    expect(at(50, 20)).toEqual({ r: 128, g: 128 })
  })

  it('aspire vers l’intérieur sur les bords', () => {
    expect(at(0, 20).r).toBeGreaterThan(200) // bord gauche → on lit plus à droite
    expect(at(W - 1, 20).r).toBeLessThan(60) // bord droit → on lit plus à gauche
    expect(at(50, 0).g).toBeGreaterThan(200) // bord haut → on lit plus bas
    expect(at(50, 0).r).toBe(128) // … sans décalage horizontal
  })

  it('a la bonne taille (RGBA)', () => {
    expect(map.length).toBe(W * H * 4)
  })
})
