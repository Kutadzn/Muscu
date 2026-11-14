import { createContext, useContext } from 'react'

export interface Celebration {
  exerciseName: string
  /** Lignes du type « 1RM estimé : 55 kg ». */
  lines: string[]
}

export const CelebrationContext = createContext<((c: Celebration) => void) | null>(null)

/** Déclenche l'animation « Nouveau record ! » par-dessus l'écran. */
export function useCelebrate() {
  const fn = useContext(CelebrationContext)
  if (!fn) throw new Error('useCelebrate doit être utilisé sous <CelebrationProvider>')
  return fn
}
