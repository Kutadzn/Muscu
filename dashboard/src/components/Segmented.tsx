import { cx } from '~/lib';

/** Choix exclusif en pastilles de verre (periode, mesure…). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex gap-1 rounded-full bg-glass/25 p-1 shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.3)]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            'h-8 rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-200',
            o.value === value ? 'pill !h-8 !px-3.5 !text-[13px] text-ink' : 'text-ink-2 hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
