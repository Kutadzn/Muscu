import { createContext, useContext } from 'react'

export interface ConfirmOptions {
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  /** Bouton de confirmation rouge (suppression…). */
  danger?: boolean
}

export type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>

export const ConfirmContext = createContext<ConfirmFn | null>(null)

/**
 * Remplace `window.confirm()` par une jolie fenêtre, utilisable avec `await` :
 *
 *     const confirm = useConfirm()
 *     if (await confirm({ title: 'Supprimer ?', danger: true })) { … }
 */
export function useConfirm(): ConfirmFn {
  const fn = useContext(ConfirmContext)
  if (!fn) throw new Error('useConfirm doit être utilisé sous <ConfirmProvider>')
  return fn
}
