import { Timer, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { SETTINGS } from '../../data/settingsRepo'
import { LiquidGlass } from '../../components/liquid/LiquidGlass'
import { formatClock } from '../../domain/format'
import { useSetting } from '../../hooks/useData'
import { useNow } from '../../hooks/useNow'
import { RestTimerContext, type RestTimerApi } from './restTimerContext'

/** Clé localStorage : le minuteur survit à un rechargement de la page. */
const STORAGE_KEY = 'muscu.restEndsAt'

function readStoredEnd(): number | null {
  try {
    const value = Number(localStorage.getItem(STORAGE_KEY))
    return value > Date.now() ? value : null
  } catch {
    return null // localStorage peut être indisponible (navigation privée…)
  }
}

function storeEnd(value: number | null) {
  try {
    if (value === null) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, String(value))
  } catch {
    /* sans importance : le minuteur marche quand même, il ne survivra juste pas au rechargement */
  }
}

/** Petit « bip » généré avec Web Audio (aucun fichier son à télécharger). */
function beep() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.25, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.6)
    osc.onended = () => void ctx.close()
  } catch {
    /* audio non disponible */
  }
}

export function RestTimerProvider({ children }: { children: ReactNode }) {
  const [endsAt, setEndsAt] = useState<number | null>(readStoredEnd)
  const defaultSeconds = useSetting('restSeconds') ?? SETTINGS.restSeconds

  const update = useCallback((value: number | null) => {
    setEndsAt(value)
    storeEnd(value)
  }, [])

  const api = useMemo<RestTimerApi>(
    () => ({
      endsAt,
      start: (seconds = defaultSeconds) => update(Date.now() + seconds * 1000),
      add: (seconds) => {
        if (endsAt === null) return
        const next = endsAt + seconds * 1000
        update(next > Date.now() ? next : null)
      },
      stop: () => update(null),
    }),
    [endsAt, defaultSeconds, update],
  )

  return (
    <RestTimerContext.Provider value={api}>
      {children}
      {endsAt !== null && <RestTimerPill endsAt={endsAt} api={api} />}
    </RestTimerContext.Provider>
  )
}

/** Pastille flottante au-dessus de la barre d'onglets, visible sur tous les écrans. */
function RestTimerPill({ endsAt, api }: { endsAt: number; api: RestTimerApi }) {
  const now = useNow(250)
  const remaining = endsAt - now
  const finished = remaining <= 0

  // Fin du repos : vibration + bip, puis la pastille disparaît après 4 s.
  // (`stop` ne change pas une fois le repos fini, l'effet ne s'exécute donc qu'une fois.)
  const { stop } = api
  useEffect(() => {
    if (!finished) return
    navigator.vibrate?.([300, 150, 300])
    beep()
    const id = setTimeout(stop, 4000)
    return () => clearTimeout(id)
  }, [finished, stop])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] z-30 flex justify-center px-4">
      {/* Capsule de Liquid Glass ; teintée de l'accent quand le repos est terminé */}
      <LiquidGlass
        radius="pill"
        bezel={14}
        strength={28}
        className={`animate-pop pointer-events-auto flex items-center gap-1 py-1.5 pr-1.5 pl-4 transition-colors ${
          finished ? 'text-white' : ''
        }`}
        style={finished ? { backgroundColor: 'color-mix(in srgb, var(--success) 90%, transparent)' } : undefined}
      >
        <Timer size={20} className={finished ? '' : 'text-accent'} aria-hidden />
        <span className="tabular w-24 text-center font-rounded text-title-2" role="timer" aria-live="off">{finished ? 'Go !' : formatClock(remaining + 999)}</span>
        {!finished && (
          <>
            <button type="button" onClick={() => api.add(-15)} className="tabular h-10 rounded-full px-3 text-subhead font-semibold transition-colors active:bg-fill">
              −15
            </button>
            <button type="button" onClick={() => api.add(15)} className="tabular h-10 rounded-full px-3 text-subhead font-semibold transition-colors active:bg-fill">
              +15
            </button>
          </>
        )}
        <button
          type="button"
          onClick={api.stop}
          aria-label="Arrêter le minuteur"
          className="fill grid size-10 place-items-center rounded-full transition-colors active:bg-fill-2"
        >
          <X size={19} strokeWidth={2.4} aria-hidden />
        </button>
      </LiquidGlass>
    </div>
  )
}
