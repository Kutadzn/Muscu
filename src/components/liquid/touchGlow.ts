/**
 * Lueur au toucher du Liquid Glass.
 *
 * Un seul écouteur pour toute l'app : à chaque appui, on cherche la surface de verre
 * la plus proche sous le doigt et on lui donne la position du doigt dans deux variables
 * CSS (--px, --py). Le CSS (`::after` dans index.css) dessine la lueur à cet endroit.
 */
const GLASS_SELECTOR = '.glass, .glass-strong, .glass-inset, .glass-tint, .lg-press'

export function installTouchGlow(): void {
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!(e.target instanceof Element)) return
      const el = e.target.closest<HTMLElement>(GLASS_SELECTOR)
      if (!el) return
      const rect = el.getBoundingClientRect()
      el.style.setProperty('--px', `${e.clientX - rect.left}px`)
      el.style.setProperty('--py', `${e.clientY - rect.top}px`)
    },
    // passive : n'empêche jamais le défilement
    { passive: true, capture: true },
  )
}
