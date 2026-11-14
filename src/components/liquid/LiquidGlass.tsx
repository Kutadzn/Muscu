import { forwardRef, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react'
import { displacementPixels } from './displacementMap'

/**
 * La réfraction passe par `backdrop-filter: url(#filtre-svg)`. Seuls les navigateurs
 * basés sur Chromium (Chrome, Edge, Samsung Internet, Chrome Android) l'appliquent.
 * Safari (donc tous les navigateurs sur iPhone) et Firefox ignorent la règle entière :
 * on ne l'active donc que sur Chromium, les autres gardent le flou classique du CSS.
 */
const SUPPORTS_REFRACTION = (() => {
  if (typeof navigator === 'undefined') return false
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands
  return brands?.some((b) => /Chromium/i.test(b.brand)) ?? false
})()

/** Les cartes de déplacement sont mises en cache : une par taille de forme. */
const mapCache = new Map<string, string>()

function displacementDataUrl(width: number, height: number, radius: number, bezel: number): string {
  const key = `${width}x${height}r${radius}b${bezel}`
  const cached = mapCache.get(key)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.putImageData(new ImageData(displacementPixels(width, height, radius, bezel), width, height), 0, 0)
  const url = canvas.toDataURL('image/png')
  mapCache.set(key, url)
  return url
}

export interface LiquidGlassProps extends HTMLAttributes<HTMLDivElement> {
  /** Rayon des coins en px, ou 'pill' pour une capsule (rayon = demi-hauteur). */
  radius?: number | 'pill'
  /** Largeur de la zone de bord qui réfracte (px). */
  bezel?: number
  /** Force de la réfraction (px de décalage max). */
  strength?: number
  /** Flou appliqué au fond, en plus de la réfraction (px). */
  blur?: number
}

/**
 * Plaque de « Liquid Glass » : matériau translucide (classe CSS `liquid`) +
 * réfraction des bords via un filtre SVG généré à la taille exacte de l'élément.
 *
 * Utilisé pour les éléments flottants (barre d'onglets, boutons de l'en-tête,
 * minuteur) : comme chez Apple, c'est la couche de navigation qui est en verre
 * « liquide », au-dessus du contenu qui défile dessous.
 */
export const LiquidGlass = forwardRef<HTMLDivElement, LiquidGlassProps>(function LiquidGlass(
  { radius = 'pill', bezel = 16, strength = 36, blur = 3, className = '', style, children, ...rest },
  forwardedRef,
) {
  const localRef = useRef<HTMLDivElement | null>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  // useId renvoie « :r1: » ; les « : » ne sont pas valides dans url(#…)
  const filterId = `liquid-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  useLayoutEffect(() => {
    const el = localRef.current
    if (!el || !SUPPORTS_REFRACTION) return
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const w = Math.round(entry.borderBoxSize[0]?.inlineSize ?? entry.contentRect.width)
      const h = Math.round(entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height)
      setSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const r = size ? (radius === 'pill' ? Math.min(size.w, size.h) / 2 : radius) : 0
  const map = useMemo(
    () => (size && size.w > 0 && size.h > 0 ? displacementDataUrl(size.w, size.h, r, bezel) : null),
    [size, r, bezel],
  )

  const refraction: CSSProperties =
    map !== null
      ? {
          backdropFilter: `blur(${blur}px) url(#${filterId}) saturate(1.8) brightness(1.04)`,
          WebkitBackdropFilter: `blur(${blur}px) url(#${filterId}) saturate(1.8) brightness(1.04)`,
        }
      : {}

  return (
    <div
      ref={(el) => {
        localRef.current = el
        if (typeof forwardedRef === 'function') forwardedRef(el)
        else if (forwardedRef) forwardedRef.current = el
      }}
      className={`liquid ${className}`}
      style={{ borderRadius: radius === 'pill' ? 9999 : radius, ...refraction, ...style }}
      {...rest}
    >
      {map !== null && size && (
        // Le filtre SVG : on lit la carte (feImage) puis on décale le fond (feDisplacementMap).
        // color-interpolation-filters="sRGB" : sinon 128 ne serait plus exactement « neutre ».
        <svg width="0" height="0" className="pointer-events-none absolute" aria-hidden>
          <filter id={filterId} x="0" y="0" width={size.w} height={size.h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage href={map} x="0" y="0" width={size.w} height={size.h} preserveAspectRatio="none" result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={strength} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  )
})
