import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  /** Hauteur fixe (pour les listes longues) plutôt qu'ajustée au contenu. */
  tall?: boolean
}

/**
 * Panneau qui monte du bas de l'écran (le schéma de « modale » le plus naturel sur mobile).
 * Rendu dans un portail, directement sous <body>, pour passer au-dessus de tout le reste.
 */
export function BottomSheet({ open, onClose, title, children, tall = false }: BottomSheetProps) {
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

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]" role="dialog" aria-modal="true">
      <div className="animate-fade-in absolute inset-0 bg-black/25" onClick={onClose} />
      <div
        className={`animate-slide-up relative flex w-full max-w-xl flex-col glass-strong rounded-[2.25rem] ${
          tall ? 'h-[86dvh]' : 'max-h-[86dvh]'
        }`}
      >
        <div className="flex items-center gap-2 px-5 pt-4 pb-2">
          <h2 className="flex-1 text-xl font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="grid size-10 place-items-center rounded-full glass-inset"
          >
            <X size={20} />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
