import { useCallback, useRef, useState, type ReactNode } from 'react'
import { BottomSheet } from './BottomSheet'
import { Button } from './Button'
import { ConfirmContext, type ConfirmOptions } from './confirmContext'

/**
 * Fournit `useConfirm()` à toute l'app.
 * Astuce : on stocke la fonction `resolve` de la Promise dans une ref ; elle est appelée
 * avec true/false quand l'utilisateur répond, ce qui « débloque » le `await` de l'appelant.
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<((value: boolean) => void) | null>(null)

  const confirm = useCallback((opts: ConfirmOptions) => {
    setOptions(opts)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
    })
  }, [])

  const answer = useCallback((value: boolean) => {
    resolver.current?.(value)
    resolver.current = null
    setOptions(null)
  }, [])

  const close = useCallback(() => answer(false), [answer])

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <BottomSheet open={options !== null} onClose={close} title={options?.title}>
        {options?.message && <p className="mb-5 text-zinc-600 dark:text-zinc-300">{options.message}</p>}
        <div className="flex gap-3 pt-1">
          <Button variant="secondary" size="lg" className="flex-1" onClick={close}>
            {options?.cancelLabel ?? 'Annuler'}
          </Button>
          <Button variant={options?.danger ? 'danger' : 'primary'} size="lg" className="flex-1" onClick={() => answer(true)}>
            {options?.confirmLabel ?? 'Confirmer'}
          </Button>
        </div>
      </BottomSheet>
    </ConfirmContext.Provider>
  )
}
