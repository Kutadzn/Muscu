import { useState } from 'react';
import { cx, fmtShort, useWidth } from '~/lib';

export interface WeekRow {
  id: string;
  label: string;
  color: string;
  mode: 'bars' | 'line';
  values: Array<number | null>;
  format: (v: number) => string;
  target?: number | null;
  /** Ce qu'on affiche quand la semaine n'a pas de valeur. */
  empty?: string;
}

const LABEL_W = 210;
const ROW_H = 92;
const PAD = 10;

/**
 * Plusieurs mesures, une piste chacune, sur le meme axe des semaines. Chaque
 * piste a sa propre echelle (jamais deux echelles sur un meme graphique) ; le
 * survol est partage : on lit la meme semaine sur toutes les pistes a la fois.
 */
export function SyncedWeeks({ starts, rows }: { starts: Date[]; rows: WeekRow[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = starts.length;
  const plotW = Math.max(0, width - LABEL_W - 8);
  const slot = plotW / Math.max(1, n);
  const x = (i: number) => slot * i + slot / 2;
  const barW = Math.max(3, Math.min(24, slot - 4));

  const shown = (row: WeekRow) => {
    if (hover !== null) return hover;
    for (let i = n - 1; i >= 0; i--) if (row.values[i] != null) return i;
    return null;
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left) / slot);
    setHover(i >= 0 && i < n ? i : null);
  };

  return (
    <div ref={ref}>
      <div className="mb-2 flex h-6 items-end text-[12px] text-ink-2" style={{ paddingLeft: LABEL_W }}>
        {hover !== null ? (
          <span className="font-semibold text-ink">
            Semaine du {fmtShort(starts[hover]!)}
            {hover === n - 1 && ' (en cours)'}
          </span>
        ) : (
          <span>Survole une semaine pour la lire sur toutes les pistes</span>
        )}
      </div>

      {width > 0 &&
        rows.map((row) => {
          const vals = row.values.filter((v): v is number => v != null).concat(row.target ?? []);
          const idx = shown(row);
          const v = idx !== null ? row.values[idx] : null;
          let lo = row.mode === 'bars' ? 0 : Math.min(...vals);
          let hi = Math.max(...vals, 0);
          if (vals.length === 0 || hi === lo) {
            hi = (hi || 1) * 1.05;
            lo = row.mode === 'bars' ? 0 : lo * 0.95;
          } else if (row.mode === 'line') {
            const pad = (hi - lo) * 0.15;
            lo -= pad;
            hi += pad;
          }
          const y = (val: number) => PAD + (1 - (val - lo) / (hi - lo)) * (ROW_H - PAD * 2);

          // La courbe se coupe la ou une semaine manque : on ne relie pas deux points eloignes.
          const segments: string[] = [];
          let cur = '';
          row.values.forEach((val, i) => {
            if (val == null) {
              if (cur) segments.push(cur);
              cur = '';
            } else cur += `${cur ? 'L' : 'M'}${x(i).toFixed(1)},${y(val).toFixed(1)}`;
          });
          if (cur) segments.push(cur);

          return (
            <div key={row.id} className="flex items-stretch border-t border-rim/35 dark:border-rim/10">
              <div className="flex flex-col justify-center pr-4" style={{ width: LABEL_W, height: ROW_H }}>
                <span className="flex items-center gap-2 text-[13px] font-medium text-ink-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: row.color }} aria-hidden />
                  {row.label}
                </span>
                <span className="num mt-1 font-display text-[22px] font-bold tracking-[-0.03em] text-ink">
                  {v != null ? row.format(v) : (row.empty ?? '—')}
                </span>
              </div>
              <div className="relative flex-1" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
                <svg width={plotW} height={ROW_H} role="img" aria-label={`${row.label} par semaine`} className="block">
                  {hover !== null && (
                    <rect x={slot * hover} y={0} width={slot} height={ROW_H} fill="rgb(var(--ink) / 0.06)" rx={6} />
                  )}
                  {row.mode === 'bars'
                    ? row.values.map((val, i) => {
                        if (val == null || val <= 0) return null;
                        const top = y(val);
                        const base = ROW_H - PAD;
                        const r = Math.min(4, (base - top) / 2, barW / 2);
                        const x0 = x(i) - barW / 2;
                        return (
                          <path
                            key={i}
                            d={`M${x0},${base} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + barW - r} Q${x0 + barW},${top} ${x0 + barW},${top + r} V${base} Z`}
                            fill={row.color}
                            opacity={hover === null || hover === i ? 1 : 0.4}
                          />
                        );
                      })
                    : (
                        <>
                          {segments.map((d, i) => (
                            <path key={i} d={d} fill="none" stroke={row.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                          ))}
                          {row.values.map((val, i) =>
                            val == null ? null : (
                              <circle
                                key={i}
                                cx={x(i)}
                                cy={y(val)}
                                r={hover === i ? 5 : 3}
                                fill={row.color}
                                stroke="rgb(var(--ring))"
                                strokeWidth={2}
                              />
                            ),
                          )}
                        </>
                      )}
                  {row.target != null && (
                    <line
                      x1={0}
                      x2={plotW}
                      y1={y(row.target)}
                      y2={y(row.target)}
                      stroke="rgb(var(--ink) / 0.5)"
                      strokeWidth={1.5}
                      strokeDasharray="5 4"
                    />
                  )}
                </svg>
              </div>
            </div>
          );
        })}

      <div className="relative h-7 border-t border-rim/35 dark:border-rim/10" style={{ marginLeft: LABEL_W }}>
        {starts.map((s, i) => {
          const step = Math.ceil(n / 7);
          // Reperes reguliers (le dernier seulement s'il ne colle pas au precedent), plus la semaine survolee.
          const regular = i % step === 0 || (i === n - 1 && (n - 1) % step >= step / 2);
          if (hover !== null ? i !== hover && (!regular || Math.abs(i - hover) < step / 2) : !regular) return null;
          return (
            <span
              key={i}
              className={cx(
                'absolute top-2 -translate-x-1/2 whitespace-nowrap text-[11px]',
                hover === i ? 'font-semibold text-ink' : 'text-ink-3',
              )}
              style={{ left: x(i) }}
            >
              {fmtShort(s)}
            </span>
          );
        })}
      </div>
    </div>
  );
}
