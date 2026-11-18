import { Trophy } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { haptic } from '../../components/haptics'
import { CelebrationContext, type Celebration } from './celebrationContext'

const VISIBLE_MS = 2800
const EXIT_MS = 220

/**
 * « Nouveau record » : une bannière de verre qui descend du haut de l'écran, à la manière
 * de la Dynamic Island. Elle ne bloque rien (on peut continuer à saisir ses séries),
 * disparaît seule et se ferme d'un tap.
 *
 * Entrée « matérielle » (flou + échelle + opacité ensemble) : le verre arrive comme une
 * matière, pas comme un simple fondu. Sortie plus rapide que l'entrée.
 */
export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<(Celebration & { key: number }) | null>(null)
  const [shown, setShown] = useState(false)

  const celebrate = useCallback((c: Celebration) => {
    setCurrent({ ...c, key: Date.now() })
    haptic('success')
  }, [])

  // Afficher (image suivante, pour animer depuis l'état caché), puis masquer et retirer
  useEffect(() => {
    if (!current) return
    const show = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
    const hide = setTimeout(() => setShown(false), VISIBLE_MS)
    const remove = setTimeout(() => setCurrent(null), VISIBLE_MS + EXIT_MS)
    return () => {
      cancelAnimationFrame(show)
      clearTimeout(hide)
      clearTimeout(remove)
    }
  }, [current])

  const dismiss = () => {
    setShown(false)
    setTimeout(() => setCurrent(null), EXIT_MS)
  }

  return (
    <CelebrationContext.Provider value={celebrate}>
      {children}
      {current &&
        createPortal(
          <div className="pt-safe pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-4">
            <button
              key={current.key}
              type="button"
              onClick={dismiss}
              role="status"
              aria-live="polite"
              className={`glass-strong pointer-events-auto mt-2 flex w-full max-w-sm items-center gap-3 rounded-[28px] py-3 pr-5 pl-3 text-left transition-[opacity,transform,filter] ${
                shown
                  ? 'translate-y-0 scale-100 opacity-100 blur-0 duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]'
                  : '-translate-y-3 scale-95 opacity-0 blur-[6px] duration-200 ease-out motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:blur-0'
              }`}
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold text-white">
                <Trophy size={22} strokeWidth={2.2} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-footnote font-semibold text-gold">Nouveau record</span>
                <span className="block truncate text-headline">{current.exerciseName}</span>
                {current.lines.map((line) => (
                  <span key={line} className="tabular block truncate text-subhead text-label-2">
                    {line}
                  </span>
                ))}
              </span>
            </button>
          </div>,
          document.body,
        )}
    </CelebrationContext.Provider>
  )
}
