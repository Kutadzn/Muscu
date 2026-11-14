import { createContext, useContext } from 'react'

export interface RestTimerApi {
  /** Heure de fin du repos en cours (timestamp), ou null si pas de repos en cours. */
  endsAt: number | null
  /** Démarre (ou redémarre) un repos ; durée par défaut = réglage « restSeconds ». */
  start: (seconds?: number) => void
  /** Ajoute ou retire du temps au repos en cours. */
  add: (seconds: number) => void
  stop: () => void
}

export const RestTimerContext = createContext<RestTimerApi | null>(null)

export function useRestTimer(): RestTimerApi {
  const api = useContext(RestTimerContext)
  if (!api) throw new Error('useRestTimer doit être utilisé sous <RestTimerProvider>')
  return api
}
