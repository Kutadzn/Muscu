import { Dumbbell, History, LayoutList, Menu, TrendingUp, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { haptic } from './haptics'
import { LiquidGlass } from './liquid/LiquidGlass'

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

const BAR_H = 64
const PAD = 4 // marge entre le bord de la capsule et la goutte

function activeIndex(pathname: string): number {
  if (pathname === '/' || pathname.startsWith('/seance')) return 0
  const i = TABS.findIndex((t) => t.to !== '/' && pathname.startsWith(t.to))
  return i === -1 ? 0 : i
}

/*
 * Ressort physique pour déplacer la goutte (positions en px, temps en secondes).
 * Légèrement sous-amorti : la goutte dépasse un tout petit peu sa cible puis revient,
 * ce qui donne l'aspect « liquide ».
 */
const STIFFNESS = 520
const DAMPING = 2 * Math.sqrt(STIFFNESS) * 0.72

interface SpringState {
  x: number
  v: number
  target: number
  pressed: boolean
  frame: number
  last: number
}

/**
 * Comme sur iOS 26 : la barre se replie quand on fait défiler vers le bas (le contenu prend
 * la place) et revient dès qu'on remonte ou qu'on arrive en haut de la page.
 */
function useMinimizeOnScroll(): [boolean, (v: boolean) => void] {
  const [minimized, setMinimized] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const delta = y - last
      // Un peu d'hystérésis : les micro-mouvements ne font pas clignoter la barre
      if (Math.abs(delta) < 6) return
      setMinimized(delta > 0 && y > 96)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return [minimized, setMinimized]
}

interface TabBarProps {
  /** Affiche une pastille sur l'onglet « Plus » (rappel de sauvegarde). */
  moreBadge?: boolean
}

/**
 * Barre d'onglets façon iOS 26 : une capsule de Liquid Glass flottante, et une
 * « goutte » de verre sous l'onglet actif. On peut appuyer et faire glisser le doigt
 * le long de la barre : la goutte suit, grossit et s'étire selon la vitesse, puis
 * se pose sur l'onglet le plus proche au relâchement.
 */
export function TabBar({ moreBadge = false }: TabBarProps) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const active = activeIndex(pathname)
  const barRef = useRef<HTMLDivElement>(null)
  const lensRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(() => Math.min(window.innerWidth - 32, 448))
  const [pressed, setPressed] = useState(false)
  // Onglet survolé pendant un glisser (pour colorer son icône en direct)
  const [hover, setHover] = useState<number | null>(null)
  const [minimized, setMinimized] = useMinimizeOnScroll()

  const cell = (width - 2 * PAD) / TABS.length
  const centerOf = useCallback((i: number) => PAD + cell * (i + 0.5), [cell])
  const indexAt = useCallback(
    (x: number) => Math.min(TABS.length - 1, Math.max(0, Math.floor((x - PAD) / cell))),
    [cell],
  )

  const spring = useRef<SpringState>({ x: centerOf(active), v: 0, target: centerOf(active), pressed: false, frame: 0, last: 0 })

  /** Applique la position / déformation courante à la goutte (sans re-rendu React). */
  const paint = useCallback(() => {
    const s = spring.current
    const lens = lensRef.current
    if (!lens) return
    // Étirement proportionnel à la vitesse, et la goutte « gonfle » quand on appuie
    const stretch = Math.min(Math.abs(s.v) / 2500, 0.28)
    const grow = s.pressed ? 1.16 : 1
    const sx = (1 + stretch) * grow
    const sy = (1 - stretch * 0.45) * grow
    lens.style.transform = `translateX(${s.x - cell / 2}px) scale(${sx}, ${sy})`
  }, [cell])

  /** Boucle d'animation : intègre le ressort jusqu'à l'arrêt. */
  const animate = useCallback(() => {
    const s = spring.current
    if (s.frame) return
    s.last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - s.last) / 1000)
      s.last = now
      const a = STIFFNESS * (s.target - s.x) - DAMPING * s.v
      s.v += a * dt
      s.x += s.v * dt
      paint()
      if (Math.abs(s.target - s.x) < 0.3 && Math.abs(s.v) < 5 && !s.pressed) {
        s.x = s.target
        s.v = 0
        paint()
        s.frame = 0
        return
      }
      s.frame = requestAnimationFrame(step)
    }
    s.frame = requestAnimationFrame(step)
  }, [paint])

  // Largeur réelle de la barre (rotation de l'écran…)
  useLayoutEffect(() => {
    const el = barRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Changement d'onglet (ou de largeur) hors glisser : la goutte rejoint l'onglet actif
  useEffect(() => {
    const s = spring.current
    if (s.pressed) return
    s.target = centerOf(active)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.x = s.target
      paint()
    } else animate()
  }, [active, centerOf, animate, paint])

  useLayoutEffect(paint, [paint])
  // Au démontage : on arrête la boucle (et on remet frame à 0, sinon animate() croirait
  // une boucle toujours en cours — c'est ce qui arrive avec le double montage de StrictMode)
  useEffect(() => {
    const s = spring.current
    return () => {
      cancelAnimationFrame(s.frame)
      s.frame = 0
    }
  }, [])

  const localX = (e: PointerEvent) => {
    const rect = barRef.current?.getBoundingClientRect()
    const x = e.clientX - (rect?.left ?? 0)
    return Math.min(centerOf(TABS.length - 1), Math.max(centerOf(0), x))
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    try {
      // Le doigt peut sortir de la barre pendant le glisser : on continue de recevoir ses événements
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* pointeur déjà relâché : sans importance */
    }
    setMinimized(false)
    const s = spring.current
    s.pressed = true
    s.target = localX(e)
    setPressed(true)
    setHover(indexAt(s.target))
    animate()
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = spring.current
    if (!s.pressed) return
    s.target = localX(e)
    const i = indexAt(s.target)
    if (i !== hover) setHover(i)
  }

  const release = (navigateTo: boolean) => {
    const s = spring.current
    if (!s.pressed) return
    s.pressed = false
    const i = indexAt(s.target)
    s.target = centerOf(navigateTo ? i : active)
    setPressed(false)
    setHover(null)
    animate()
    const tab = TABS[i]
    if (navigateTo && tab && i !== active) {
      haptic('light')
      navigate(tab.to)
    }
  }

  const highlighted = hover ?? active

  return (
    <nav
      aria-label="Navigation principale"
      className={`fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+0.625rem)] z-30 mx-auto max-w-md origin-bottom transition-transform duration-[380ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
        minimized ? 'translate-y-1.5 scale-[0.86]' : ''
      }`}
    >
      <LiquidGlass ref={barRef} radius="pill" bezel={20} strength={44} style={{ height: BAR_H }}>
        {/*
          La goutte de verre. Au repos, elle est SOUS les icônes. Quand on appuie, elle passe
          AU-DESSUS : son filtre de réfraction déforme alors l'icône qu'elle survole (effet loupe).
        */}
        <div
          ref={lensRef}
          className={`pointer-events-none absolute top-0 left-0 will-change-transform ${pressed ? 'z-20' : 'z-0'}`}
          style={{ width: cell, height: BAR_H - 2 * PAD, marginTop: PAD }}
          aria-hidden
        >
          <LiquidGlass
            radius="pill"
            bezel={14}
            strength={pressed ? 60 : 24}
            blur={pressed ? 0 : 2}
            className="h-full w-full transition-[background-color] duration-200"
            style={{ backgroundColor: pressed ? 'rgb(255 255 255 / 0.06)' : 'var(--lg-lens)' }}
          />
        </div>

        <div
          className="relative z-10 flex h-full touch-none select-none"
          style={{ paddingInline: PAD }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => {
            // La position du relâchement fait foi (un glisser très rapide peut ne produire aucun pointermove)
            if (spring.current.pressed) spring.current.target = localX(e)
            release(true)
          }}
          onPointerCancel={() => release(false)}
        >
          {TABS.map(({ to, label, icon: Icon }, i) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              // Au doigt / à la souris, c'est onPointerUp qui navigue. Le clic « normal »
              // (detail > 0) est donc annulé ; le clavier (Entrée, detail = 0) fonctionne.
              onClick={(e) => e.detail > 0 && e.preventDefault()}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-200 focus-visible:-outline-offset-4 ${
                i === highlighted ? 'text-accent' : 'text-label'
              }`}
            >
              <Icon size={23} strokeWidth={i === highlighted ? 2.2 : 1.8} aria-hidden />
              <span
                className={`text-[10px] font-semibold tracking-tight transition-opacity duration-200 ${minimized ? 'opacity-0' : ''}`}
              >
                {label}
              </span>
              {to === '/plus' && moreBadge && (
                <span className="absolute top-2.5 right-[calc(50%-15px)] size-2 rounded-full bg-danger" aria-label="Sauvegarde conseillée" />
              )}
            </NavLink>
          ))}
        </div>
      </LiquidGlass>
    </nav>
  )
}
