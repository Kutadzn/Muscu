import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { formatNumber, parseDecimal } from '../../domain/format'

interface StepperProps {
  value: number
  onChange: (value: number) => void
  step: number
  /** Arrondi appliqué à la valeur saisie (ex. au 0,5 pour les kg, à l'unité pour les reps). */
  normalize: (value: number) => number
  min?: number
  label: string
  /** Version plus compacte pour les lignes de séries. */
  compact?: boolean
}

/**
 * Champ numérique avec boutons − et +.
 * Le nombre central est aussi un vrai champ texte : un tap ouvre le pavé numérique
 * du téléphone (inputMode="decimal") pour taper directement 42,5.
 */
export function Stepper({ value, onChange, step, normalize, min = 0, label, compact = false }: StepperProps) {
  // Texte en cours de frappe ; `null` = pas en train d'éditer (on affiche alors `value`).
  const [draft, setDraft] = useState<string | null>(null)

  const commit = () => {
    if (draft !== null) {
      const parsed = parseDecimal(draft)
      if (parsed !== null) onChange(Math.max(min, normalize(parsed)))
    }
    setDraft(null)
  }

  const bump = (delta: number) => onChange(Math.max(min, normalize(value + delta)))
  const btn = `grid shrink-0 place-items-center rounded-xl bg-zinc-200/80 active:scale-90 active:bg-zinc-300 dark:bg-zinc-700/70 dark:active:bg-zinc-600 transition ${
    compact ? 'h-12 w-8' : 'size-14'
  }`

  return (
    <div className={compact ? 'flex min-w-0 flex-1 items-center gap-1' : 'flex items-center gap-1'}>
      <button type="button" className={btn} onClick={() => bump(-step)} aria-label={`${label} moins ${step}`}>
        <Minus size={compact ? 18 : 22} strokeWidth={3} />
      </button>
      <input
        aria-label={label}
        inputMode="decimal"
        enterKeyHint="done"
        value={draft ?? formatNumber(value).replace(/\s/g, '')}
        onFocus={(e) => {
          setDraft(formatNumber(value).replace(/\s/g, ''))
          // Sélectionne tout : la frappe remplace directement l'ancienne valeur
          e.currentTarget.select()
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className={`tabular min-w-0 rounded-lg bg-transparent text-center font-black outline-none focus:bg-accent/10 ${
          compact ? 'h-12 w-0 min-w-0 flex-1 text-xl' : 'h-14 w-20 text-3xl'
        }`}
      />
      <button type="button" className={btn} onClick={() => bump(step)} aria-label={`${label} plus ${step}`}>
        <Plus size={compact ? 18 : 22} strokeWidth={3} />
      </button>
    </div>
  )
}
