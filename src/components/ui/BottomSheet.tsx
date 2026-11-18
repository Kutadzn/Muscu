import { X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  /** Hauteur fixe (pour les listes longues) plutôt qu'ajustée au contenu. */
  tall?: boolean
}

/** Durée de la fermeture : plus courte que l'ouverture (le système répond, il ne présente pas). */
const EXIT_MS = 240
/** Glisser vers le bas au-delà de cette distance (px) ferme le panneau… */
const DISMISS_DISTANCE = 100
/** … ou un geste rapide, même court (px/ms, seuil de Sonner). */
const DISMISS_VELOCITY = 0.11

/**
 * Panneau qui monte du bas de l'écran (le schéma de « modale » le plus naturel sur mobile).
 * Rendu dans un portail, directement sous <body>, pour passer au-dessus de tout le reste.
 *
 * - Ouverture / fermeture en transitions CSS (interruptibles, contrairement aux keyframes),
 *   courbe « tiroir iOS » à l'ouverture, sortie plus rapide.
 * - On peut le fermer en le faisant glisser vers le bas depuis son en-tête.
 * - Pendant la fermeture, on continue d'afficher le dernier contenu (sinon il disparaîtrait
 *   avant la fin de l'animation, le parent l'ayant déjà vidé).
 */
export function BottomSheet({ open, onClose, title, children, tall = false }: BottomSheetProps) {
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ y0: number; t0: number; dy: number } | null>(null)
  const [frozen, setFrozen] = useState({ title, children })

  // Ajustements pendant le rendu (motif recommandé par React plutôt qu'un effet) :
  // monter dès l'ouverture, masquer dès la fermeture, et mémoriser le contenu affiché
  // tant que c'est ouvert (il reste visible pendant l'animation de fermeture).
  if (open && !mounted) setMounted(true)
  if (!open && shown) setShown(false)
  if (open && (frozen.title !== title || frozen.children !== children)) setFrozen({ title, children })

  // Afficher deux images après le montage (pour que la position de départ soit peinte) ;
  // démonter une fois la transition de sortie finie.
  useEffect(() => {
    if (open) {
      let inner = 0
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setShown(true))
      })
      return () => {
        cancelAnimationFrame(outer)
        cancelAnimationFrame(inner)
      }
    }
    const t = setTimeout(() => setMounted(false), EXIT_MS)
    return () => clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    // Empêche la page derrière de défiler pendant que le panneau est ouvert
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  // --- Glisser pour fermer (depuis l'en-tête). On modifie `transform` directement sur
  // l'élément pendant le geste : aucun re-rendu React à chaque mouvement du doigt.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current || (e.target as Element).closest('button')) return // un seul doigt ; le × reste un bouton
    drag.current = { y0: e.clientY, t0: performance.now(), dy: 0 }
    try {
      e.currentTarget.setPointerCapture(e.pointerId) // le doigt peut sortir de l'en-tête
    } catch {
      /* pointeur déjà relâché */
    }
    if (panelRef.current) panelRef.current.style.transition = 'none'
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || !panelRef.current) return
    d.dy = e.clientY - d.y0
    // Vers le haut : friction (le panneau résiste au lieu de buter contre un mur invisible)
    const y = d.dy > 0 ? d.dy : d.dy * 0.15
    panelRef.current.style.transform = `translateY(${y}px)`
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (!d || !panelRef.current) return
    const velocity = d.dy / Math.max(1, performance.now() - d.t0)
    // On rend la main aux classes CSS (transition). Si on ferme, on garde le décalage du doigt :
    // le panneau repart de là où on l'a lâché au lieu de remonter avant de descendre.
    panelRef.current.style.transition = ''
    if (d.dy > DISMISS_DISTANCE || (d.dy > 20 && velocity > DISMISS_VELOCITY)) onClose()
    else panelRef.current.style.transform = ''
  }

  if (!mounted) return null
  const content = open ? { title, children } : frozen

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center p-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] ${
        shown ? '' : 'pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`absolute inset-0 bg-black/25 transition-opacity ${shown ? 'opacity-100 duration-300' : 'opacity-0 duration-200'}`}
        onClick={onClose}
      />
      <div
        ref={panelRef}
        className={`glass-strong relative flex w-full max-w-xl flex-col rounded-[2.25rem] transition-[translate,transform,opacity] ${
          tall ? 'h-[86dvh]' : 'max-h-[86dvh]'
        } ${
          shown
            ? 'translate-y-0 duration-[420ms] ease-[cubic-bezier(0.32,0.72,0,1)]'
            : // Mouvement réduit : simple fondu, sans déplacement
              'translate-y-[calc(100%+1rem)] duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:translate-y-0 motion-reduce:opacity-0'
        }`}
      >
        <div
          className="cursor-grab touch-none px-5 pt-2 pb-2"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {/* Poignée : indique qu'on peut faire glisser le panneau */}
          <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-zinc-400/50" aria-hidden />
          <div className="flex items-center gap-2">
            <h2 className="flex-1 text-xl font-bold">{content.title}</h2>
            <button type="button" onClick={onClose} aria-label="Fermer" className="grid size-10 place-items-center rounded-full glass-inset">
              <X size={20} />
            </button>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-5">{content.children}</div>
      </div>
    </div>,
    document.body,
  )
}
