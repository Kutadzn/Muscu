import { Trophy } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CelebrationContext, type Celebration } from './celebrationContext'

const DURATION_MS = 2600

/**
 * Affiche « Nouveau record » par-dessus l'écran pendant quelques secondes.
 * Volontairement sobre : un panneau de verre qui apparaît avec un léger rebond,
 * une vibration courte, et c'est tout. Un tap le ferme.
 */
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
            className="animate-fade-in fixed inset-0 z-[60] flex items-center justify-center bg-black/25 p-6"
            onClick={() => setCurrent(null)}
            role="status"
          >
            <div className="glass-strong animate-pop w-full max-w-xs rounded-3xl px-5 py-6 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-gold text-white shadow-sm shadow-black/20">
                <Trophy size={28} strokeWidth={2} />
              </span>
              <p className="mt-3 text-xs font-semibold tracking-widest text-zinc-500 uppercase dark:text-zinc-400">Nouveau record</p>
              <p className="mt-1 text-xl font-black">{current.exerciseName}</p>
              {current.lines.map((line) => (
                <p key={line} className="tabular mt-1 font-semibold text-zinc-600 dark:text-zinc-300">
                  {line}
                </p>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </CelebrationContext.Provider>
  )
}
