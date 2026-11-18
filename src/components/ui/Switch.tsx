interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}

/**
 * Interrupteur iOS (vert quand activé). Un vrai <button role="switch"> : accessible au
 * clavier et aux lecteurs d'écran. Le pouce glisse avec une courbe ease-out de 200 ms.
 */
export function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200 ${checked ? 'bg-success' : 'bg-fill-2'}`}
    >
      <span
        aria-hidden
        className={`absolute top-[2px] left-[2px] size-[27px] rounded-full bg-white shadow-[0_3px_8px_rgb(0_0_0/0.15),0_1px_1px_rgb(0_0_0/0.16)] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          checked ? 'translate-x-5' : ''
        }`}
      />
    </button>
  )
}
