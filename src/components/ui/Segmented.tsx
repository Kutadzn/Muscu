interface SegmentedProps<T extends string> {
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  /** Nom accessible du groupe. */
  label: string
}

/**
 * Sélecteur segmenté iOS : une piste grise, un segment blanc en relief sous l'option
 * choisie, qui glisse d'une option à l'autre (transform uniquement, 250 ms).
 */
export function Segmented<T extends string>({ value, options, onChange, label }: SegmentedProps<T>) {
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div role="radiogroup" aria-label={label} className="fill relative grid rounded-[10px] p-0.5" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {/* Le segment sélectionné : un seul élément déplacé, plutôt qu'un fond par option */}
      <span
        aria-hidden
        className="absolute top-0.5 bottom-0.5 left-0.5 rounded-[8px] bg-surface shadow-[0_3px_8px_rgb(0_0_0/0.12),0_1px_1px_rgb(0_0_0/0.04)] transition-transform duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:bg-[#636366]"
        style={{ width: `calc((100% - 4px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`relative z-10 h-8 truncate px-2 text-subhead transition-[font-weight] ${o.value === value ? 'font-semibold' : 'text-label'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
