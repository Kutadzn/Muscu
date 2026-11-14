import { Dumbbell, History, LayoutList, Menu, TrendingUp, type LucideIcon } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'

interface Tab {
  to: string
  label: string
  icon: LucideIcon
}

const TABS: readonly Tab[] = [
  { to: '/', label: 'Séance', icon: Dumbbell },
  { to: '/programmes', label: 'Programmes', icon: LayoutList },
  { to: '/progres', label: 'Progrès', icon: TrendingUp },
  { to: '/historique', label: 'Historique', icon: History },
  { to: '/plus', label: 'Plus', icon: Menu },
]

/*
 * Géométrie de la barre (en pixels).
 *
 *        ╭──╮            ← bosse : arc de rayon BUMP_R autour de la bulle active
 *   ╭───╯ ●  ╰─────────╮ ← TOP : haut de la barre
 *   │  ○   ○   ○   ○   │
 *   ╰──────────────────╯ ← TOP + BAR_H
 */
const BAR_H = 60
const CORNER = BAR_H / 2 // barre en forme de pilule
const BUBBLE = 48 // diamètre de la bulle de l'onglet actif
const BUMP_R = 30 // rayon de la bosse (bulle + 6 px de verre autour)
const SHOULDER = 12 // largeur des « épaules » qui raccordent la bosse à la barre
const LIFT = 6 // la bulle dépasse un peu au-dessus de la ligne de la barre
const TOP = BUMP_R + LIFT + 4 // place réservée au-dessus de la barre pour la bosse
const HEIGHT = TOP + BAR_H

/**
 * Contour de la barre avec sa bosse centrée en `cx`, au format SVG `path`.
 * Ce même tracé sert à découper le verre (clip-path) et à dessiner le liseré.
 *
 * A = arc de cercle, C = courbe de Bézier (raccord arrondi), H = ligne horizontale.
 */
function barPath(width: number, cx: number): string {
  const bottom = TOP + BAR_H
  const cy = TOP - LIFT
  const left = cx - BUMP_R
  const right = cx + BUMP_R
  return [
    `M ${CORNER} ${TOP}`,
    `H ${left - SHOULDER}`,
    // épaule gauche : la barre remonte doucement vers la bosse
    `C ${left - SHOULDER / 3} ${TOP} ${left} ${TOP - 1} ${left} ${cy}`,
    // la bosse : un demi-cercle au-dessus de la bulle
    `A ${BUMP_R} ${BUMP_R} 0 0 1 ${right} ${cy}`,
    // épaule droite, symétrique
    `C ${right} ${TOP - 1} ${right + SHOULDER / 3} ${TOP} ${right + SHOULDER} ${TOP}`,
    `H ${width - CORNER}`,
    `A ${CORNER} ${CORNER} 0 0 1 ${width - CORNER} ${bottom}`,
    `H ${CORNER}`,
    `A ${CORNER} ${CORNER} 0 0 1 ${CORNER} ${TOP}`,
    'Z',
  ].join(' ')
}

/**
 * Marge intérieure gauche/droite pour que la bosse ne « morde » jamais sur les bouts
 * arrondis de la pilule, même quand le premier ou le dernier onglet est actif.
 * (On résout : marge + largeur d'un onglet / 2 ≥ centre minimal autorisé.)
 */
function sidePadding(width: number): number {
  const minCenter = CORNER + BUMP_R + SHOULDER
  const n = TABS.length
  return Math.max(12, (minCenter - width / (2 * n)) / (1 - 1 / n))
}

function activeIndex(pathname: string): number {
  if (pathname === '/' || pathname.startsWith('/seance')) return 0
  const i = TABS.findIndex((t) => t.to !== '/' && pathname.startsWith(t.to))
  return i === -1 ? 0 : i
}

/** Anime une valeur numérique vers sa cible (ease-out, ~280 ms) avec requestAnimationFrame. */
function useAnimatedValue(target: number): number {
  const [value, setValue] = useState(target)
  const current = useRef(target)
  useEffect(() => {
    const from = current.current
    if (from === target) return
    const start = performance.now()
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280
    let frame = 0
    const step = (now: number) => {
      const t = duration === 0 ? 1 : Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - t) ** 3
      current.current = from + (target - from) * eased
      setValue(current.current)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])
  return value
}

interface TabBarProps {
  /** Affiche une pastille sur l'onglet « Plus » (rappel de sauvegarde). */
  moreBadge?: boolean
}

/**
 * Barre d'onglets flottante en verre. L'onglet actif « sort » de la barre dans une
 * bulle colorée, et la barre se déforme (bosse) pour l'accueillir.
 */
export function TabBar({ moreBadge = false }: TabBarProps) {
  const { pathname } = useLocation()
  const ref = useRef<HTMLElement>(null)
  const [width, setWidth] = useState(() => Math.min(window.innerWidth - 24, 576))

  // On mesure la largeur réelle de la barre (et on suit ses changements : rotation…)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const pad = sidePadding(width)
  const cell = (width - 2 * pad) / TABS.length
  const active = activeIndex(pathname)
  const cx = useAnimatedValue(pad + cell * (active + 0.5))
  const d = barPath(width, cx)
  const activeTab = TABS[active] ?? TABS[0]
  const ActiveIcon = activeTab?.icon ?? Dumbbell
  const bubbleStyle = { width: BUBBLE, height: BUBBLE, left: cx - BUBBLE / 2, top: TOP - LIFT - BUBBLE / 2 }

  return (
    <nav
      ref={ref}
      aria-label="Navigation principale"
      className="pointer-events-none fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] z-30 mx-auto max-w-xl"
      style={{ height: HEIGHT }}
    >
      {/*
        Ombre portée, uniquement à l'EXTÉRIEUR de la forme : sous du verre translucide,
        une ombre classique se verrait à travers. On floute donc le contour, puis un masque
        (rectangle blanc moins la forme en noir) efface la partie située sous la barre.
      */}
      <svg className="pointer-events-none absolute inset-0 overflow-visible" width={width} height={HEIGHT} aria-hidden>
        <defs>
          <filter id="tabbar-shadow" x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
          <mask id="tabbar-outside" maskUnits="userSpaceOnUse" x={-40} y={-40} width={width + 80} height={HEIGHT + 80}>
            <rect x={-40} y={-40} width={width + 80} height={HEIGHT + 80} fill="white" />
            <path d={d} fill="black" />
          </mask>
        </defs>
        <g mask="url(#tabbar-outside)">
          <path d={d} transform="translate(0 6)" fill="var(--bar-shadow)" filter="url(#tabbar-shadow)" />
        </g>
      </svg>
      {/* Le verre, découpé selon le contour (le flou d'arrière-plan suit la découpe) */}
      <div className="glass-strong pointer-events-auto absolute inset-0 border-0" style={{ clipPath: `path('${d}')` }} />
      {/* Le liseré du verre, dessiné en SVG : une bordure CSS serait coupée par clip-path */}
      <svg className="pointer-events-none absolute inset-0" width={width} height={HEIGHT} aria-hidden>
        <path d={d} fill="none" stroke="var(--bar-stroke)" strokeWidth={1} />
      </svg>

      <ul className="absolute inset-x-0 bottom-0 flex" style={{ height: BAR_H, paddingInline: pad }}>
        {TABS.map(({ to, label, icon: Icon }, i) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              aria-label={label}
              title={label}
              className="pointer-events-auto relative grid h-full w-full place-items-center text-zinc-600 dark:text-zinc-300"
            >
              {/* L'icône de l'onglet actif est affichée dans la bulle */}
              <Icon size={22} strokeWidth={1.8} className={i === active ? 'invisible' : ''} />
              {to === '/plus' && moreBadge && i !== active && (
                <span className="absolute top-3.5 right-[calc(50%-14px)] size-2 rounded-full bg-rose-500" />
              )}
            </NavLink>
          </li>
        ))}
      </ul>

      {/* Bulle de l'onglet actif, qui dépasse au-dessus de la barre */}
      <NavLink
        to={activeTab?.to ?? '/'}
        aria-hidden
        tabIndex={-1}
        className="pointer-events-auto absolute grid place-items-center rounded-full bg-accent text-white shadow-md shadow-black/25"
        style={bubbleStyle}
      >
        <ActiveIcon size={22} strokeWidth={2} />
      </NavLink>
    </nav>
  )
}
