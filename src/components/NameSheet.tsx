import { useState } from 'react'
import { BottomSheet } from './ui/BottomSheet'
import { Button } from './ui/Button'
import { input } from './ui/styles'

interface NameSheetProps {
  open: boolean
  title: string
  initial?: string
  placeholder?: string
  submitLabel: string
  onClose: () => void
  onSubmit: (name: string) => void
}

/** Petit panneau pour saisir un nom (nouveau programme, renommage…). */
export function NameSheet({ open, title, initial = '', placeholder, submitLabel, onClose, onSubmit }: NameSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      {/* `key` : remonte le formulaire à chaque ouverture, pour repartir de `initial` */}
      {open && <NameForm key={initial} initial={initial} placeholder={placeholder} submitLabel={submitLabel} onSubmit={onSubmit} />}
    </BottomSheet>
  )
}

function NameForm({
  initial,
  placeholder,
  submitLabel,
  onSubmit,
}: Pick<NameSheetProps, 'initial' | 'placeholder' | 'submitLabel' | 'onSubmit'>) {
  const [name, setName] = useState(initial ?? '')
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (name.trim()) onSubmit(name.trim())
      }}
    >
      <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder={placeholder} autoFocus />
      <Button type="submit" size="lg" block disabled={!name.trim()}>
        {submitLabel}
      </Button>
    </form>
  )
}
