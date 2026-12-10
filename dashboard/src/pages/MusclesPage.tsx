import { useMemo, useRef, useState } from 'react';
import { MUSCLE_GROUP_LABELS } from '@/data/seedExercises';
import { PageHeader } from '~/components/PageHeader';
import { Panel } from '~/components/Section';
import { Segmented } from '~/components/Segmented';
import { Tooltip, TipLabel, TipValue } from '~/components/Tooltip';
import { useDash } from '~/data/DataProvider';
import { muscleWeeks, weekStarts, type MuscleRow } from '~/data/derive';
import { cx, fmt, fmt1, fmtAgo, fmtShort } from '~/lib';

type Span = '4' | '12' | '26';
const SPANS: Array<{ value: Span; label: string }> = [
  { value: '4', label: '4 semaines' },
  { value: '12', label: '12 semaines' },
  { value: '26', label: '6 mois' },
];

/** Repere courant pour l'hypertrophie : de 10 a 20 series effectives par muscle et par semaine. */
const GUIDE_LO = 10;
const GUIDE_HI = 20;

const label = (r: MuscleRow) => MUSCLE_GROUP_LABELS[r.group];

export default function MusclesPage() {
  const data = useDash();
  const now = useMemo(() => new Date(), [data]);
  const [span, setSpan] = useState<Span>('12');
  const count = Number(span);

  const groupOf = useMemo(() => {
    const m = new Map(data.muscu.exercises.map((e) => [e.id, e.muscleGroup]));
    return (id: string) => m.get(id);
  }, [data.muscu.exercises]);

  const starts = useMemo(() => weekStarts(count, now), [count, now]);
  // La semaine en cours n'est pas finie : les moyennes portent sur les semaines completes.
  const rows = useMemo(() => muscleWeeks(data.muscu.workouts, groupOf, starts), [data.muscu.workouts, groupOf, starts]);
  const full = Math.max(1, count - 1);
  const perWeek = (r: MuscleRow) => r.sets.slice(0, -1).reduce((a, b) => a + b, 0) / full;

  const ranked = [...rows].sort((a, b) => perWeek(b) - perWeek(a));
  const trained = ranked.filter((r) => r.total > 0);
  const top = trained[0];
  // Le plus faible parmi les muscles travailles : ceux jamais touches ont leur propre liste.
  const low = [...trained].reverse().find((r) => perWeek(r) < GUIDE_LO && r !== top);
  const maxPerWeek = Math.max(GUIDE_HI + 2, ...ranked.map(perWeek));

  const lead =
    top && perWeek(top) > 0
      ? `${label(top)} en tête avec ${fmt1(perWeek(top))} séries par semaine${
          low ? ` ; ${label(low).toLowerCase()} à la traîne (${fmt1(perWeek(low))}).` : '.'
        }`
      : 'Aucune série enregistrée sur la période.';

  const byLast = [...rows].sort((a, b) => (a.lastAt ?? 0) - (b.lastAt ?? 0));

  return (
    <div className="mx-auto w-full max-w-[1260px] px-6 pb-16 pt-12 xl:px-10">
      <PageHeader
        title="Muscles."
        lead={lead}
        aside={<Segmented label="Période" value={span} options={SPANS} onChange={setSpan} />}
      />

      <div className="grid grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] gap-6">
        <Panel title="Séries par semaine" aside={`Moyenne des ${full} semaines complètes`}>
          <div className="relative">
            {/* La bande du repere 10-20, derriere toutes les barres. */}
            <div
              className="pointer-events-none absolute bottom-0 top-0 rounded-[8px] bg-up/[0.09] shadow-[inset_1px_0_0_rgb(var(--up)/0.35),inset_-1px_0_0_rgb(var(--up)/0.35)]"
              style={{
                left: `calc(120px + 12px + (100% - 120px - 12px - 68px - 12px) * ${GUIDE_LO / maxPerWeek})`,
                width: `calc((100% - 120px - 12px - 68px - 12px) * ${(GUIDE_HI - GUIDE_LO) / maxPerWeek})`,
              }}
              aria-hidden
            />
            <ul className="relative flex flex-col gap-2.5">
              {ranked.map((r) => {
                const v = perWeek(r);
                return (
                  <li key={r.group} className="grid grid-cols-[120px_minmax(0,1fr)_68px] items-center gap-3">
                    <span className={cx('truncate text-[14px] font-medium', v > 0 ? 'text-ink' : 'text-ink-3')}>{label(r)}</span>
                    <span className="h-3.5 overflow-hidden rounded-full bg-ink/[0.06]">
                      <span className="block h-full rounded-full bg-muscu" style={{ width: `${(v / maxPerWeek) * 100}%` }} />
                    </span>
                    <span className="num text-right text-[14px] font-semibold text-ink">{v > 0 ? fmt1(v) : '—'}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-5 flex items-center gap-2 text-[13px] text-ink-2">
            <span className="inline-block h-3 w-5 rounded-[4px] bg-up/15 shadow-[inset_0_0_0_1px_rgb(var(--up)/0.4)]" aria-hidden />
            Repère courant pour la prise de muscle : {GUIDE_LO} à {GUIDE_HI} séries par semaine.
          </p>
        </Panel>

        <Panel title="Dernière fois travaillé">
          <ul className="divide-y divide-rim/35 dark:divide-rim/10">
            {byLast.map((r) => {
              const days = r.lastAt ? Math.floor((now.getTime() - r.lastAt) / 86_400_000) : null;
              return (
                <li key={r.group} className="flex items-baseline justify-between py-2.5">
                  <span className="text-[14px] font-medium text-ink">{label(r)}</span>
                  <span className={cx('num text-[13px]', days === null || days > 7 ? 'font-semibold text-ink' : 'text-ink-2')}>
                    {r.lastAt ? fmtAgo(new Date(r.lastAt), now) : 'jamais'}
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel className="mt-6" title="Semaine par semaine" aside="Séries effectives">
        <MuscleGrid rows={ranked} starts={starts} />
      </Panel>

      <Panel className="mt-6" title="Volume soulevé par muscle" aside={`Sur ${count} semaines`}>
        <VolumeShare rows={trained} />
      </Panel>
    </div>
  );
}

/* -------------------------------------------------- grille semaines --- */

function MuscleGrid({ rows, starts }: { rows: MuscleRow[]; starts: Date[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ r: number; w: number; x: number; y: number } | null>(null);
  const max = Math.max(1, ...rows.flatMap((r) => r.sets));
  // Une seule teinte, du plus clair au plus dense (4 paliers + le vide).
  const level = (v: number) => (v === 0 ? 0 : Math.min(4, Math.ceil((v / max) * 4)));
  const fill = ['bg-ink/[0.06]', 'bg-muscu/25', 'bg-muscu/45', 'bg-muscu/70', 'bg-muscu'];

  return (
    <div ref={box} className="relative" onPointerLeave={() => setHover(null)}>
      <div className="grid items-center gap-x-3 gap-y-1.5" style={{ gridTemplateColumns: `120px repeat(${starts.length}, minmax(0, 1fr))` }}>
        <span />
        {starts.map((s, i) => (
          <span key={i} className="truncate text-center text-[11px] text-ink-3">
            {i % Math.ceil(starts.length / 6) === 0 || i === starts.length - 1 ? (i === starts.length - 1 ? 'Cette sem.' : fmtShort(s)) : ''}
          </span>
        ))}
        {rows.map((r, ri) => (
          <Row key={r.group}>
            <span className="truncate text-[13px] font-medium text-ink">{MUSCLE_GROUP_LABELS[r.group]}</span>
            {r.sets.map((v, wi) => (
              <span
                key={wi}
                onPointerEnter={(e) => {
                  const b = box.current!.getBoundingClientRect();
                  const c = e.currentTarget.getBoundingClientRect();
                  setHover({ r: ri, w: wi, x: c.left - b.left + c.width / 2, y: c.top - b.top });
                }}
                className={cx(
                  'h-6 rounded-[6px] transition-shadow',
                  fill[level(v)],
                  hover?.r === ri && hover.w === wi && 'shadow-[0_0_0_2px_rgb(var(--ink)/0.7)]',
                )}
              />
            ))}
          </Row>
        ))}
      </div>
      {hover && (
        <Tooltip x={hover.x} y={hover.y}>
          <TipValue>
            {rows[hover.r]!.sets[hover.w]} série{rows[hover.r]!.sets[hover.w]! > 1 ? 's' : ''}
          </TipValue>
          <TipLabel>
            {MUSCLE_GROUP_LABELS[rows[hover.r]!.group]} · semaine du {fmtShort(starts[hover.w]!)}
          </TipLabel>
        </Tooltip>
      )}
      <div className="mt-4 flex items-center justify-end gap-2 text-[12px] text-ink-2">
        Moins
        {fill.map((f) => (
          <span key={f} className={cx('h-3 w-5 rounded-[4px]', f)} aria-hidden />
        ))}
        Plus
      </div>
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/* ---------------------------------------------------- part du volume --- */

function VolumeShare({ rows }: { rows: MuscleRow[] }) {
  const sorted = [...rows].filter((r) => r.volumeKg > 0).sort((a, b) => b.volumeKg - a.volumeKg);
  const total = sorted.reduce((s, r) => s + r.volumeKg, 0);
  if (total === 0) return <p className="text-[15px] text-ink-2">Aucun volume sur la période.</p>;
  return (
    <ul className="grid grid-cols-2 gap-x-10 gap-y-3">
      {sorted.map((r) => {
        const share = r.volumeKg / total;
        return (
          <li key={r.group} className="grid grid-cols-[110px_minmax(0,1fr)_120px] items-center gap-3">
            <span className="truncate text-[14px] font-medium text-ink">{MUSCLE_GROUP_LABELS[r.group]}</span>
            <span className="h-3 overflow-hidden rounded-full bg-ink/[0.06]">
              <span className="block h-full rounded-full bg-muscu" style={{ width: `${(share / (sorted[0]!.volumeKg / total)) * 100}%` }} />
            </span>
            <span className="num text-right text-[13px] text-ink-2">
              <span className="font-semibold text-ink">{Math.round(share * 100)} %</span> · {r.volumeKg < 10_000 ? fmt1(r.volumeKg / 1000) : fmt(r.volumeKg / 1000)} t
            </span>
          </li>
        );
      })}
    </ul>
  );
}
