import { useEffect, useRef, useState } from 'react'
import { input } from '../../components/ui/styles'

interface NoteFieldProps {
  value: string
  onSave: (value: string) => void
}

const SAVE_DELAY_MS = 500

/**
 * Note libre de la séance.
 * On garde le texte dans un état local et on enregistre en base 0,5 s après la dernière
 * frappe (« debounce ») : écrire en base à chaque lettre ferait sauter le curseur.
 */
export function NoteField({ value, onSave }: NoteFieldProps) {
  const [text, setText] = useState(value)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pending = useRef<string | null>(null)
  const saveRef = useRef(onSave)

  useEffect(() => {
    saveRef.current = onSave
  }, [onSave])

  // Au démontage (changement d'écran), on enregistre ce qui n'a pas encore été sauvegardé.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
      if (pending.current !== null) saveRef.current(pending.current)
    },
    [],
  )

  const change = (next: string) => {
    setText(next)
    pending.current = next
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      saveRef.current(next)
      pending.current = null
    }, SAVE_DELAY_MS)
  }

  return (
    <textarea
      className={`${input} h-auto min-h-24 resize-none py-3`}
      placeholder="Note : sensations, douleur, réglage machine…"
      value={text}
      onChange={(e) => change(e.target.value)}
      rows={3}
    />
  )
}
