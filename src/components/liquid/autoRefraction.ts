import { displacementDataUrl, SUPPORTS_REFRACTION } from './refraction'

/**
 * Réfraction automatique de toutes les surfaces de verre (cartes `.glass`, panneaux
 * `.glass-strong`), sans avoir à les envelopper une par une dans <LiquidGlass>.
 *
 * Fonctionnement :
 * 1. un MutationObserver repère les éléments de verre ajoutés / retirés de la page ;
 * 2. un ResizeObserver donne leur taille (et la suit) ;
 * 3. pour chacun, on crée un filtre SVG avec sa carte de déplacement, et on pose son
 *    adresse dans la variable CSS `--lg-refraction` de l'élément. Le CSS l'insère dans
 *    son `backdrop-filter` (voir `.glass` dans index.css).
 *
 * Sur Safari / Firefox, rien n'est installé : la variable reste vide et le verre reste
 * simplement flouté.
 */

// Seulement le verre épais (panneaux) : le contenu est opaque, le verre flottant a son propre composant
const SELECTOR = '.glass-strong'
const SVG_NS = 'http://www.w3.org/2000/svg'
/** Largeur de la zone de bord qui réfracte, et force de la déviation (px). */
const BEZEL = 18
const STRENGTH = { card: 34, panel: 26 }
/** Les cartes sont calculées en demi-résolution (4× moins de calcul, invisible à l'œil). */
const RESOLUTION = 0.5

export function installAutoRefraction(): void {
  if (!SUPPORTS_REFRACTION) return

  // Conteneur invisible pour tous les filtres
  const defs = document.createElementNS(SVG_NS, 'svg')
  defs.setAttribute('width', '0')
  defs.setAttribute('height', '0')
  defs.setAttribute('aria-hidden', 'true')
  defs.style.position = 'absolute'
  document.body.appendChild(defs)

  let counter = 0
  const filters = new Map<Element, SVGFilterElement>()

  const update = (el: HTMLElement, width: number, height: number) => {
    const w = Math.round(width)
    const h = Math.round(height)
    if (w < 16 || h < 16) return
    const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2)
    const href = displacementDataUrl(w, h, radius, BEZEL, RESOLUTION)

    let filter = filters.get(el)
    if (!filter) {
      filter = document.createElementNS(SVG_NS, 'filter')
      filter.id = `lg-auto-${++counter}`
      filter.setAttribute('x', '0')
      filter.setAttribute('y', '0')
      filter.setAttribute('filterUnits', 'userSpaceOnUse')
      // sRGB : sinon la valeur 128 (« pas de déplacement ») serait faussée
      filter.setAttribute('color-interpolation-filters', 'sRGB')
      const image = document.createElementNS(SVG_NS, 'feImage')
      image.setAttribute('x', '0')
      image.setAttribute('y', '0')
      image.setAttribute('preserveAspectRatio', 'none')
      image.setAttribute('result', 'map')
      const displace = document.createElementNS(SVG_NS, 'feDisplacementMap')
      displace.setAttribute('in', 'SourceGraphic')
      displace.setAttribute('in2', 'map')
      displace.setAttribute('xChannelSelector', 'R')
      displace.setAttribute('yChannelSelector', 'G')
      displace.setAttribute('scale', String(el.classList.contains('glass-strong') ? STRENGTH.panel : STRENGTH.card))
      filter.append(image, displace)
      defs.appendChild(filter)
      filters.set(el, filter)
      el.style.setProperty('--lg-refraction', `url(#${filter.id})`)
    }
    filter.setAttribute('width', String(w))
    filter.setAttribute('height', String(h))
    const image = filter.firstElementChild
    image?.setAttribute('width', String(w))
    image?.setAttribute('height', String(h))
    image?.setAttribute('href', href)
  }

  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const box = entry.borderBoxSize[0]
      update(entry.target as HTMLElement, box?.inlineSize ?? entry.contentRect.width, box?.blockSize ?? entry.contentRect.height)
    }
  })

  const track = (el: Element) => {
    if (!filters.has(el)) resizeObserver.observe(el)
  }
  const untrack = (el: Element) => {
    resizeObserver.unobserve(el)
    filters.get(el)?.remove()
    filters.delete(el)
    if (el instanceof HTMLElement) el.style.removeProperty('--lg-refraction')
  }

  /** Applique `fn` à un nœud et à tous ses descendants qui sont du verre. */
  const each = (node: Node, fn: (el: Element) => void) => {
    if (!(node instanceof Element)) return
    if (node.matches(SELECTOR)) fn(node)
    node.querySelectorAll(SELECTOR).forEach(fn)
  }

  new MutationObserver((mutations) => {
    for (const m of mutations) {
      m.addedNodes.forEach((n) => each(n, track))
      m.removedNodes.forEach((n) => each(n, untrack))
      // Un élément qui gagne ou perd la classe de verre
      if (m.type === 'attributes' && m.target instanceof Element) {
        if (m.target.matches(SELECTOR)) track(m.target)
        else if (filters.has(m.target)) untrack(m.target)
      }
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })

  each(document.body, track)
}
