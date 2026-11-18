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
  const btn = `fill grid shrink-0 place-items-center rounded-[10px] text-label transition-[transform,background-color] duration-150 active:scale-[0.94] active:bg-fill-2 ${
    compact ? 'h-11 w-8' : 'size-12 rounded-full'
  }`

  return (
    <div className={compact ? 'flex min-w-0 flex-1 items-center gap-1' : 'flex items-center gap-1'}>
      <button type="button" className={btn} onClick={() => bump(-step)} aria-label={`${label} moins ${step}`}>
        <Minus size={compact ? 17 : 20} strokeWidth={2.6} aria-hidden />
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
        className={`tabular min-w-0 rounded-[10px] bg-transparent text-center font-rounded font-semibold outline-none focus:bg-accent/12 focus:text-accent ${
          compact ? 'h-11 w-0 min-w-0 flex-1 text-[1.375rem]' : 'h-12 w-20 text-title-2'
        }`}
      />
      <button type="button" className={btn} onClick={() => bump(step)} aria-label={`${label} plus ${step}`}>
        <Plus size={compact ? 17 : 20} strokeWidth={2.6} aria-hidden />
      </button>
    </div>
  )
}
