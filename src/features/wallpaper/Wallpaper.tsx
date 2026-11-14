import { useEffect } from 'react'
import { useSetting } from '../../hooks/useData'

/**
 * Photo de fond d'écran choisie par l'utilisateur, derrière toute l'app (comme le
 * fond d'écran d'un iPhone). C'est elle qui donne tout son intérêt au verre transparent :
 * on la voit à travers les cartes, déformée sur leurs bords.
 *
 * Un voile léger (--wallpaper-dim) garde le texte lisible.
 */
export function Wallpaper() {
  const wallpaper = useSetting('wallpaper')

  // Signale au CSS qu'une photo est affichée (il renforce alors la lisibilité du texte)
  useEffect(() => {
    const root = document.documentElement
    if (wallpaper) root.dataset.wallpaper = 'on'
    else delete root.dataset.wallpaper
  }, [wallpaper])

  if (!wallpaper) return null
  return (
    <div className="pointer-events-none fixed inset-0" style={{ zIndex: -1 }} aria-hidden>
      <img src={wallpaper} alt="" className="size-full object-cover" />
      <div className="absolute inset-0" style={{ backgroundColor: 'var(--wallpaper-dim)' }} />
    </div>
  )
}
