/**
 * Barre d'onglets flottante en Liquid Glass, reprise de l'ancien Muscu et
 * partagée par les trois sections : une capsule de verre, et une « goutte »
 * sous l'onglet actif. On peut appuyer et glisser le doigt le long de la barre :
 * la goutte suit, gonfle et s'étire selon la vitesse, puis se pose sur l'onglet
 * le plus proche au relâchement. Elle se replie quand on fait défiler vers le
 * bas et revient dès qu'on remonte.
 *
 * Styles en CSS simple (liquid/liquid.css) et en ligne, pas en classes
 * Tailwind : la section Santé a sa propre config Tailwind, confinée.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { LiquidGlass } from './liquid/LiquidGlass';

export interface LiquidTab {
  to: string;
  label: string;
  Icon: LucideIcon;
  /** Pastille (séance en cours…). */
  dot?: boolean;
}

const BAR_H = 64;
const PAD = 4; // marge entre le bord de la capsule et la goutte

/*
 * Ressort physique de la goutte (px, secondes). Légèrement sous-amorti : elle
 * dépasse un peu sa cible puis revient, ce qui donne l'aspect « liquide ».
 */
const STIFFNESS = 520;
const DAMPING = 2 * Math.sqrt(STIFFNESS) * 0.72;

interface SpringState {
  x: number;
  v: number;
  target: number;
  pressed: boolean;
  frame: number;
  last: number;
}

/** Onglet actif : le chemin le plus long qui préfixe l'URL ('/' seulement en exact). */
function activeIndex(tabs: readonly LiquidTab[], pathname: string, fallback: number): number {
  let best = -1;
  let len = -1;
  tabs.forEach((t, i) => {
    const match = t.to === '/' ? pathname === '/' : pathname === t.to || pathname.startsWith(t.to + '/');
    if (match && t.to.length > len) {
      best = i;
      len = t.to.length;
    }
  });
  return best === -1 ? fallback : best;
}

/**
 * Comme sur iOS 26 : repliée quand on fait défiler vers le bas, de retour dès
 * qu'on remonte. Le défilement se fait dans un <main> et non la fenêtre :
 * on écoute en capture, le seul moyen d'entendre `scroll` d'un descendant.
 */
function useMinimizeOnScroll(): [boolean, (v: boolean) => void] {
  const [minimized, setMinimized] = useState(false);
  useEffect(() => {
    const last = new WeakMap<EventTarget, number>();
    const onScroll = (e: Event) => {
      const el = e.target;
      if (!(el instanceof HTMLElement) || !el.classList.contains('scroll-area')) return;
      const y = el.scrollTop;
      const prev = last.get(el) ?? 0;
      const delta = y - prev;
      // Hystérésis : les micro-mouvements ne font pas clignoter la barre.
      if (Math.abs(delta) < 6) return;
      setMinimized(delta > 0 && y > 96);
      last.set(el, y);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', onScroll, { capture: true });
  }, []);
  return [minimized, setMinimized];
}

export function LiquidTabBar({
  tabs,
  accent = 'rgb(var(--accent))',
  fallback = 0,
}: {
  tabs: readonly LiquidTab[];
  /** Couleur de l'onglet actif. */
  accent?: string;
  /** Onglet considéré actif quand aucun ne correspond à l'URL (écran de détail…). */
  fallback?: number;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const active = activeIndex(tabs, pathname, fallback);
  const barRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(() => Math.min(window.innerWidth, 448) - 32);
  const [pressed, setPressed] = useState(false);
  // Onglet survolé pendant un glisser, pour colorer son icône en direct.
  const [hover, setHover] = useState<number | null>(null);
  const [minimized, setMinimized] = useMinimizeOnScroll();

  const n = tabs.length;
  const cell = (width - 2 * PAD) / n;
  const centerOf = useCallback((i: number) => PAD + cell * (i + 0.5), [cell]);
  const indexAt = useCallback((x: number) => Math.min(n - 1, Math.max(0, Math.floor((x - PAD) / cell))), [cell, n]);

  const spring = useRef<SpringState>({
    x: centerOf(active),
    v: 0,
    target: centerOf(active),
    pressed: false,
    frame: 0,
    last: 0,
  });

  /** Position et déformation courantes de la goutte, sans re-rendu React. */
  const paint = useCallback(() => {
    const s = spring.current;
    const lens = lensRef.current;
    if (!lens) return;
    const stretch = Math.min(Math.abs(s.v) / 2500, 0.28);
    const grow = s.pressed ? 1.16 : 1;
    lens.style.transform = `translateX(${s.x - cell / 2}px) scale(${(1 + stretch) * grow}, ${(1 - stretch * 0.45) * grow})`;
  }, [cell]);

  /** Boucle d'animation : intègre le ressort jusqu'à l'arrêt. */
  const animate = useCallback(() => {
    const s = spring.current;
    if (s.frame) return;
    s.last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - s.last) / 1000);
      s.last = now;
      const a = STIFFNESS * (s.target - s.x) - DAMPING * s.v;
      s.v += a * dt;
      s.x += s.v * dt;
      paint();
      if (Math.abs(s.target - s.x) < 0.3 && Math.abs(s.v) < 5 && !s.pressed) {
        s.x = s.target;
        s.v = 0;
        paint();
        s.frame = 0;
        return;
      }
      s.frame = requestAnimationFrame(step);
    };
    s.frame = requestAnimationFrame(step);
  }, [paint]);

  // Largeur réelle de la barre (rotation de l'écran…).
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Changement d'onglet (ou de largeur) hors glisser : la goutte rejoint l'onglet actif.
  useEffect(() => {
    const s = spring.current;
    if (s.pressed) return;
    s.target = centerOf(active);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.x = s.target;
      paint();
    } else animate();
  }, [active, centerOf, animate, paint]);

  useLayoutEffect(paint, [paint]);

  // Au démontage : on arrête la boucle (et frame à 0, à cause du double montage de StrictMode).
  useEffect(() => {
    const s = spring.current;
    return () => {
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
  }, []);

  const localX = (e: PointerEvent) => {
    const rect = barRef.current?.getBoundingClientRect();
    const x = e.clientX - (rect?.left ?? 0);
    return Math.min(centerOf(n - 1), Math.max(centerOf(0), x));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    try {
      // Le doigt peut sortir de la barre pendant le glisser : on garde ses événements.
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointeur déjà relâché */
    }
    setMinimized(false);
    const s = spring.current;
    s.pressed = true;
    s.target = localX(e);
    setPressed(true);
    setHover(indexAt(s.target));
    animate();
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = spring.current;
    if (!s.pressed) return;
    s.target = localX(e);
    const i = indexAt(s.target);
    if (i !== hover) setHover(i);
  };

  const release = (go: boolean) => {
    const s = spring.current;
    if (!s.pressed) return;
    s.pressed = false;
    const i = indexAt(s.target);
    s.target = centerOf(go ? i : active);
    setPressed(false);
    setHover(null);
    animate();
    const tab = tabs[i];
    if (go && tab) {
      if (i !== active) navigator.vibrate?.(8);
      // Même onglet : on revient à sa racine (depuis un écran de détail).
      if (i !== active || pathname !== tab.to) navigate(tab.to);
    }
  };

  const highlighted = hover ?? active;

  return (
    <nav
      aria-label="Navigation principale"
      className="lg-tabbar"
      style={{
        margin: '0 16px',
        // Pose sur la zone de la barre d'accueil, comme la tab bar native d'iOS 26,
        // au lieu de s'empiler au-dessus : ~22 pt du bas sur un iPhone a Face ID.
        marginBottom: 'max(10px, calc(env(safe-area-inset-bottom) - 12px))',
        transformOrigin: 'bottom center',
        transition: 'transform 380ms cubic-bezier(0.32, 0.72, 0, 1)',
        transform: minimized ? 'translateY(6px) scale(0.86)' : undefined,
      }}
    >
      <LiquidGlass ref={barRef} radius="pill" bezel={20} strength={44} style={{ height: BAR_H }}>
        {/* La goutte. Au repos SOUS les icônes ; quand on appuie, AU-DESSUS : sa
            réfraction déforme alors l'icône survolée (effet loupe). */}
        <div
          ref={lensRef}
          aria-hidden
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            top: 0,
            left: 0,
            zIndex: pressed ? 20 : 0,
            willChange: 'transform',
            width: cell,
            height: BAR_H - 2 * PAD,
            marginTop: PAD,
          }}
        >
          <LiquidGlass
            radius="pill"
            bezel={14}
            strength={pressed ? 60 : 24}
            blur={pressed ? 0 : 2}
            style={{
              width: '100%',
              height: '100%',
              transition: 'background-color 200ms',
              backgroundColor: pressed ? 'rgb(255 255 255 / 0.06)' : 'var(--lg-lens)',
            }}
          />
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 10,
            display: 'flex',
            height: '100%',
            paddingInline: PAD,
            touchAction: 'none',
            userSelect: 'none',
            WebkitUserSelect: 'none',
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => {
            // La position du relâchement fait foi (un glisser très rapide peut n'émettre aucun pointermove).
            if (spring.current.pressed) spring.current.target = localX(e);
            release(true);
          }}
          onPointerCancel={() => release(false)}
        >
          {tabs.map(({ to, label, Icon, dot }, i) => {
            const on = i === highlighted;
            return (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                // Au doigt / à la souris, c'est onPointerUp qui navigue : le clic
                // « normal » (detail > 0) est annulé ; le clavier (detail = 0) marche.
                onClick={(e) => e.detail > 0 && e.preventDefault()}
                className="lg-tab"
                style={{ color: on ? accent : undefined }}
                aria-current={i === active ? 'page' : undefined}
              >
                <span style={{ position: 'relative', display: 'inline-flex' }}>
                  <Icon size={23} strokeWidth={on ? 2.3 : 1.8} aria-hidden />
                  {dot && (
                    <span
                      aria-label="En cours"
                      style={{
                        position: 'absolute',
                        top: -2,
                        right: -4,
                        width: 8,
                        height: 8,
                        borderRadius: 9999,
                        backgroundColor: '#30D158',
                      }}
                    />
                  )}
                </span>
                <span className="lg-tab-label" style={{ opacity: minimized ? 0 : 1 }}>
                  {label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </LiquidGlass>
    </nav>
  );
}

/**
 * Bas d'écran flottant : barre d'onglets et bandeaux (séance repliée, chrono
 * de repos) posés PAR-DESSUS le contenu, qui défile dessous et se voit à
 * travers le verre. Sa hauteur est publiée dans `--dock-h`, que le <main>
 * reprend en marge basse pour que la fin de la page reste atteignable.
 */
export function Dock({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const set = () => root.style.setProperty('--dock-h', `${Math.ceil(el.getBoundingClientRect().height)}px`);
    set();
    const observer = new ResizeObserver(set);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--dock-h');
    };
  }, []);
  return (
    <div
      ref={ref}
      className="lg-dock"
      style={{ position: 'absolute', insetInline: 0, bottom: 0, zIndex: 30, pointerEvents: 'none' }}
    >
      {children}
    </div>
  );
}
