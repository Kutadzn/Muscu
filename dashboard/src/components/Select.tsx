import { Check, ChevronDown, Search } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '~/lib';

export interface SelectOption {
  value: string;
  label: string;
}
export interface SelectGroup {
  label?: string;
  /** Couleur du groupe (hexadecimal) : donne une pastille de filtre coloree. */
  color?: string;
  options: SelectOption[];
}

const MAX_H = 340;
const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * Menu deroulant en verre, a la place du <select> du navigateur. Liste en
 * portail (jamais coupee par un panneau qui defile), placee sous le bouton ou
 * au-dessus s'il manque de place. Clavier : fleches, Entree, Echap, Debut/Fin ;
 * avec `searchable`, on tape pour filtrer (accents ignores).
 */
export function Select({
  value,
  onChange,
  groups,
  placeholder = 'Choisir…',
  label,
  searchable = false,
  size = 'md',
  className,
  triggerClassName,
}: {
  value: string;
  onChange: (value: string) => void;
  groups: SelectGroup[];
  placeholder?: string;
  label: string;
  searchable?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  triggerClassName?: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  /** Filtre par groupe (pastilles sous la recherche) ; null = tous. */
  const [cat, setCat] = useState<string | null>(null);
  const chips = searchable && groups.filter((g) => g.label).length > 1;
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxH: number } | null>(null);

  const all = useMemo(() => groups.flatMap((g) => g.options), [groups]);
  const current = all.find((o) => o.value === value);

  const shown = useMemo(() => {
    const q = norm(query.trim());
    const pool = cat ? groups.filter((g) => g.label === cat) : groups;
    if (!q) return pool;
    return pool
      .map((g) => ({ ...g, options: g.options.filter((o) => norm(o.label).includes(q)) }))
      .filter((g) => g.options.length > 0);
  }, [groups, query, cat]);
  const flat = useMemo(() => shown.flatMap((g) => g.options), [shown]);

  const place = () => {
    const r = trigger.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    const width = Math.max(r.width, 220);
    const left = Math.min(r.left, window.innerWidth - width - 12);
    if (below >= Math.min(MAX_H, 220) || below >= above)
      setPos({ left, width, top: r.bottom + 6, maxH: Math.min(MAX_H, below) });
    else setPos({ left, width, bottom: window.innerHeight - r.top + 6, maxH: Math.min(MAX_H, above) });
  };

  const openMenu = () => {
    setQuery('');
    setCat(null);
    setActive(Math.max(0, all.findIndex((o) => o.value === value)));
    place();
    setOpen(true);
  };
  const close = (focus = true) => {
    setOpen(false);
    if (focus) trigger.current?.focus();
  };
  const pick = (o: SelectOption) => {
    onChange(o.value);
    close();
  };

  useLayoutEffect(() => {
    if (!open) return;
    const on = () => place();
    window.addEventListener('resize', on);
    window.addEventListener('scroll', on, true);
    return () => {
      window.removeEventListener('resize', on);
      window.removeEventListener('scroll', on, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!list.current?.contains(t) && !trigger.current?.contains(t)) close(false);
    };
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, [open]);

  // L'option active reste visible quand on navigue au clavier.
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  useEffect(() => setActive(0), [query, cat]);

  const onKey = (e: KeyboardEvent) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(flat.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActive(flat.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const o = flat[active];
      if (o) pick(o);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') close(false);
  };

  const h = size === 'sm' ? '!h-9 text-[14px]' : size === 'lg' ? '!h-11' : '!h-10';
  let index = -1;

  return (
    <div className={cx('relative', className)}>
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onKey}
        className={cx(
          'field flex items-center justify-between gap-2 !pr-3 text-left',
          h,
          open && '!shadow-[inset_0_0_0_2px_rgb(var(--muscu)/0.7)]',
          triggerClassName,
        )}
      >
        <span className={cx('truncate', !current && 'text-ink-3')}>{current?.label ?? placeholder}</span>
        <ChevronDown
          size={16}
          strokeWidth={2.3}
          aria-hidden
          className={cx('shrink-0 text-ink-2 transition-transform duration-200', open && 'rotate-180')}
        />
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={list}
            className="menu-pop glass glass-strong fixed z-50 flex flex-col overflow-hidden !rounded-[20px] p-1.5"
            style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH }}
          >
            {searchable && (
              <label className="relative mb-1 block shrink-0">
                <span className="sr-only">Filtrer</span>
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onKey}
                  placeholder="Rechercher"
                  aria-controls={`${id}-list`}
                  aria-activedescendant={flat[active] ? `${id}-${active}` : undefined}
                  className="field !h-10 !rounded-[14px] !pl-9 text-[14px]"
                />
              </label>
            )}
            {chips && (
              <div
                role="toolbar"
                aria-label="Filtrer par groupe"
                className="chip-row -mx-1.5 mb-1 flex shrink-0 gap-1.5 overflow-x-auto px-1.5 py-1"
                onWheel={(e) => {
                  // La molette fait glisser la rangee de cote.
                  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY;
                }}
              >
                <Chip label="Tous" active={cat === null} onClick={() => setCat(null)} />
                {groups
                  .filter((g) => g.label)
                  .map((g) => (
                    <Chip key={g.label} label={g.label!} color={g.color} active={cat === g.label} onClick={() => setCat(cat === g.label ? null : g.label!)} />
                  ))}
              </div>
            )}
            <div id={`${id}-list`} role="listbox" aria-label={label} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {shown.map((g, gi) => (
                <div key={g.label ?? gi} role="group" aria-label={g.label}>
                  {g.label && (
                    <p className="px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-3" aria-hidden>
                      {g.label}
                    </p>
                  )}
                  {g.options.map((o) => {
                    index += 1;
                    const i = index;
                    const selected = o.value === value;
                    return (
                      <div
                        key={o.value}
                        id={`${id}-${i}`}
                        data-index={i}
                        role="option"
                        aria-selected={selected}
                        onPointerMove={() => setActive(i)}
                        onClick={() => pick(o)}
                        className={cx(
                          'flex cursor-pointer items-center justify-between gap-3 rounded-[12px] px-3 py-2 text-[14px] transition-colors duration-100',
                          i === active ? 'bg-glass/70 shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.5)]' : '',
                          selected ? 'font-semibold text-ink' : 'text-ink',
                        )}
                      >
                        <span className="truncate">{o.label}</span>
                        {selected && <Check size={15} strokeWidth={2.6} className="shrink-0 text-muscu-ink" aria-hidden />}
                      </div>
                    );
                  })}
                </div>
              ))}
              {flat.length === 0 && <p className="px-3 py-3 text-[14px] text-ink-2">Aucun résultat.</p>}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/**
 * Pastille de filtre : verre et point de couleur au repos, pleine de la couleur
 * du groupe quand elle est choisie (texte blanc, jamais du texte colore sur verre).
 */
function Chip({ label, color, active, onClick }: { label: string; color?: string; active: boolean; onClick: () => void }) {
  const c = color ?? 'rgb(var(--muscu))';
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={(e) => {
        e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        onClick();
      }}
      className={cx(
        'inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold transition-[background-color,box-shadow,color] duration-150 active:scale-[0.97]',
        active
          ? 'text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_4px_12px_-4px_var(--chip)]'
          : 'bg-ink/[0.06] text-ink shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.55)] hover:bg-ink/[0.1] dark:bg-glass/45 dark:hover:bg-glass/75',
      )}
      style={{ '--chip': c, backgroundColor: active ? c : undefined } as CSSProperties}
    >
      {!active && color && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c }} aria-hidden />}
      {label}
    </button>
  );
}
