import { CalendarRange, CornerDownLeft, Dumbbell, FileText, History, Search, Settings } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { MUSCLE_GROUP_LABELS } from '@/data/seedExercises';
import { workoutVolume } from '@/lib/metrics';
import { useDash } from '~/data/DataProvider';
import { cx, fmt, fmtDay } from '~/lib';

interface Hit {
  id: string;
  group: string;
  label: string;
  hint: string;
  href: string;
  Icon: typeof Search;
  /** Texte sur lequel on cherche (sans accents). */
  hay: string;
}

const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

const PAGES: Array<[string, string, typeof Search]> = [
  ['accueil', 'Accueil', FileText],
  ['progression', 'Progression', FileText],
  ['muscles', 'Muscles', FileText],
  ['historique', 'Historique', History],
  ['nutrition', 'Nutrition', FileText],
  ['croisement', 'Croisement', FileText],
  ['programmes', 'Programmes', CalendarRange],
  ['bilan', 'Bilan du mois', FileText],
  ['reglages', 'Réglages', Settings],
];

/**
 * Recherche dans tout le tableau de bord : pages, mouvements, programmes et
 * seances (par nom ou par date, « mars », « 12 nov »…). Entree ouvre le
 * resultat, Echap ferme.
 */
export function SearchPalette({ onClose }: { onClose: () => void }) {
  const data = useDash();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  const all = useMemo<Hit[]>(() => {
    const hits: Hit[] = PAGES.map(([id, label, Icon]) => ({
      id: `p-${id}`,
      group: 'Pages',
      label,
      hint: 'Page',
      href: `/${id}`,
      Icon,
      hay: norm(label),
    }));
    for (const e of data.muscu.exercises)
      hits.push({
        id: `e-${e.id}`,
        group: 'Mouvements',
        label: e.name,
        hint: MUSCLE_GROUP_LABELS[e.muscleGroup],
        href: `/progression/${encodeURIComponent(e.id)}`,
        Icon: Dumbbell,
        hay: norm(`${e.name} ${MUSCLE_GROUP_LABELS[e.muscleGroup]}`),
      });
    for (const r of data.muscu.routines)
      hits.push({
        id: `r-${r.id}`,
        group: 'Programmes',
        label: r.name || 'Sans nom',
        hint: `${r.items.length} mouvement${r.items.length > 1 ? 's' : ''}`,
        href: `/programmes/${encodeURIComponent(r.id)}`,
        Icon: CalendarRange,
        hay: norm(r.name),
      });
    for (const w of [...data.muscu.workouts].reverse()) {
      const day = fmtDay(new Date(w.startedAt));
      hits.push({
        id: `w-${w.id}`,
        group: 'Séances',
        label: w.name || 'Séance libre',
        hint: `${day} · ${fmt(workoutVolume(w))} kg`,
        href: `/historique/${encodeURIComponent(w.id)}`,
        Icon: History,
        hay: norm(`${w.name} ${day}`),
      });
    }
    return hits;
  }, [data]);

  const shown = useMemo(() => {
    const words = norm(q.trim()).split(/\s+/).filter(Boolean);
    if (!words.length) return all.filter((h) => h.group === 'Pages' || h.group === 'Programmes');
    const per = new Map<string, number>();
    return all.filter((h) => {
      if (!words.every((w) => h.hay.includes(w))) return false;
      // Quelques resultats par groupe : la liste reste lisible.
      const n = per.get(h.group) ?? 0;
      per.set(h.group, n + 1);
      return n < (h.group === 'Séances' ? 8 : 6);
    });
  }, [all, q]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (h: Hit) => {
    location.hash = h.href;
    onClose();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(shown.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const h = shown[active];
      if (h) go(h);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  let index = -1;
  const groups = [...new Set(shown.map((h) => h.group))];

  return createPortal(
    <div className="fixed inset-0 z-[60] flex justify-center bg-[rgb(var(--shadow)/0.18)] px-6 pt-[12vh]" onPointerDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Rechercher"
        onPointerDown={(e) => e.stopPropagation()}
        className="menu-pop glass flex h-fit max-h-[70vh] w-full max-w-[620px] flex-col overflow-hidden !rounded-[26px]"
      >
        <label className="flex items-center gap-3 border-b border-rim/35 px-5 dark:border-rim/10">
          <Search size={19} strokeWidth={2.2} className="shrink-0 text-ink-2" aria-hidden />
          <span className="sr-only">Rechercher</span>
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Une page, un mouvement, une séance, une date…"
            className="h-16 flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-ink-3"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={shown[active] ? `hit-${active}` : undefined}
          />
          <kbd className="rounded-[6px] bg-ink/[0.07] px-1.5 py-0.5 text-[11px] font-semibold text-ink-3">Échap</kbd>
        </label>
        <div id="search-results" ref={list} role="listbox" aria-label="Résultats" className="min-h-0 flex-1 overflow-y-auto p-2">
          {groups.map((g) => (
            <div key={g} role="group" aria-label={g}>
              <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-3" aria-hidden>
                {g}
              </p>
              {shown
                .filter((h) => h.group === g)
                .map((h) => {
                  index += 1;
                  const i = index;
                  return (
                    <div
                      key={h.id}
                      id={`hit-${i}`}
                      data-index={i}
                      role="option"
                      aria-selected={i === active}
                      onPointerMove={() => setActive(i)}
                      onClick={() => go(h)}
                      className={cx(
                        'flex cursor-pointer items-center gap-3 rounded-[14px] px-3 py-2.5',
                        i === active && 'bg-glass/70 shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.5)]',
                      )}
                    >
                      <h.Icon size={17} strokeWidth={2.1} className="shrink-0 text-ink-2" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold text-ink">{h.label}</span>
                        <span className="block truncate text-[12px] text-ink-2 first-letter:uppercase">{h.hint}</span>
                      </span>
                      {i === active && <CornerDownLeft size={15} className="shrink-0 text-ink-3" aria-hidden />}
                    </div>
                  );
                })}
            </div>
          ))}
          {shown.length === 0 && <p className="px-3 py-6 text-center text-[15px] text-ink-2">Rien ne correspond à « {q} ».</p>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
