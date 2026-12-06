import { displacementPixels } from './displacementMap'

/**
 * La réfraction passe par `backdrop-filter: url(#filtre-svg)`. Seuls les navigateurs
 * basés sur Chromium (Chrome, Edge, Samsung Internet, Chrome Android) l'appliquent.
 * Safari (donc tous les navigateurs sur iPhone) et Firefox ignorent la règle entière :
 * on ne l'active donc que sur Chromium, les autres gardent le flou classique du CSS.
 */
export const SUPPORTS_REFRACTION = (() => {
  if (typeof navigator === 'undefined') return false
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands
  return brands?.some((b) => /Chromium/i.test(b.brand)) ?? false
})()

/** Les cartes de déplacement sont mises en cache : une par taille de forme. */
const mapCache = new Map<string, string>()

/**
 * Image PNG (data URL) de la carte de déplacement d'une forme.
 *
 * @param resolution facteur de résolution (0,5 = deux fois moins de pixels dans chaque
 *   sens, quatre fois moins de calcul). Le filtre SVG l'étire ensuite à la taille réelle :
 *   la réfraction est une variation douce, la perte de précision ne se voit pas.
 */
export function displacementDataUrl(width: number, height: number, radius: number, bezel: number, resolution = 1): string {
  const w = Math.max(1, Math.round(width * resolution))
  const h = Math.max(1, Math.round(height * resolution))
  const r = radius * resolution
  const b = Math.max(1, bezel * resolution)
  const key = `${w}x${h}r${r}b${b}`
  const cached = mapCache.get(key)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.putImageData(new ImageData(displacementPixels(w, h, r, b), w, h), 0, 0)
  const url = canvas.toDataURL('image/png')
  mapCache.set(key, url)
  return url
}
