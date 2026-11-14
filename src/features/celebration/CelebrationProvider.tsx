import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { MUSCLE_GROUP_INFO } from '../../domain/muscleGroups'
import { CelebrationContext, type Celebration } from './celebrationContext'

const DURATION_MS = 2800

/** Couleurs des confettis : celles des groupes musculaires, pour rester dans le thème. */
const CONFETTI_COLORS = Object.values(MUSCLE_GROUP_INFO).map((g) => g.color)

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<(Celebration & { key: number }) | null>(null)

  const celebrate = useCallback((c: Celebration) => {
    setCurrent({ ...c, key: Date.now() })
    navigator.vibrate?.([60, 40, 120])
  }, [])

  // Disparition automatique après quelques secondes
  useEffect(() => {
    if (!current) return
    const id = setTimeout(() => setCurrent(null), DURATION_MS)
    return () => clearTimeout(id)
  }, [current])

  return (
    <CelebrationContext.Provider value={celebrate}>
      {children}
      {current &&
        createPortal(
          <div
            key={current.key}
            className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center p-6"
            onClick={() => setCurrent(null)}
          >
            <Confetti />
            <div className="animate-pop relative w-full max-w-xs rounded-3xl bg-gradient-to-br from-amber-300 via-gold to-orange-500 p-1 shadow-2xl shadow-amber-500/40">
              <div className="rounded-[22px] bg-white px-5 py-6 text-center dark:bg-zinc-900">
                <div className="animate-shine text-7xl">🏆</div>
                <p className="mt-2 text-sm font-black tracking-widest text-amber-500 uppercase">Nouveau record !</p>
                <p className="mt-1 text-xl font-black">{current.exerciseName}</p>
                {current.lines.map((line) => (
                  <p key={line} className="tabular mt-1 font-semibold text-zinc-600 dark:text-zinc-300">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </CelebrationContext.Provider>
  )
}

/**
 * Confettis en CSS pur : des petits carrés qui tombent avec l'API Web Animations.
 * Les positions sont tirées au hasard une seule fois, à l'initialisation de l'état.
 */
function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 36 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 300,
      duration: 1400 + Math.random() * 1200,
      rotate: Math.random() * 720 - 360,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    })),
  )
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute -top-4 block h-3 w-2 rounded-sm"
          style={{ left: `${p.left}%`, backgroundColor: p.color }}
          ref={(el) => {
            el?.animate(
              [
                { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
                { transform: `translateY(105vh) rotate(${p.rotate}deg)`, opacity: 0.8 },
              ],
              { duration: p.duration, delay: p.delay, easing: 'cubic-bezier(.25,.6,.5,1)', fill: 'forwards' },
            )
          }}
        />
      ))}
    </div>
  )
}
