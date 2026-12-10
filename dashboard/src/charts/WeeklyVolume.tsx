import { useState } from 'react';
import { Tooltip, TipLabel, TipValue } from '~/components/Tooltip';
import { fmt, fmtCompact, fmtShort, useWidth } from '~/lib';
import type { WeekStat } from '~/data/derive';

const H = 232;
const AXIS_W = 44;
const BOTTOM = 26;

/**
 * Volume par semaine. Une seule serie : la semaine en cours porte la couleur,
 * les precedentes la meme teinte en retrait. Survol : valeur + seances.
 */
export function WeeklyVolume({ weeks }: { weeks: WeekStat[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const max = Math.max(...weeks.map((w) => w.volumeKg));
  const step = niceStep(max / 4);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);

  const plotW = Math.max(0, width - AXIS_W);
  const slot = plotW / weeks.length;
  const barW = Math.min(24, slot - 6);
  const plotH = H - BOTTOM;
  const PAD_TOP = 10;
  const y = (v: number) => PAD_TOP + (1 - v / top) * (plotH - PAD_TOP);

  return (
    <div ref={ref} className="relative" style={{ height: H }}>
      {width > 0 && (
        <svg width={width} height={H} role="img" aria-label="Volume soulevé par semaine, 16 dernières semaines">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={AXIS_W} x2={width} y1={y(t)} y2={y(t)} stroke="rgb(var(--ink) / 0.1)" strokeWidth={1} />
              <text x={AXIS_W - 10} y={y(t)} dy="0.32em" textAnchor="end" className="num fill-ink-3 text-[11px]">
                {fmtCompact(t)}
              </text>
            </g>
          ))}
          {weeks.map((w, i) => {
            const cx = AXIS_W + slot * i + slot / 2;
            const h = plotH - y(w.volumeKg);
            const current = i === weeks.length - 1;
            const r = Math.min(4, h);
            return (
              <g key={i}>
                <path
                  d={`M${cx - barW / 2},${plotH} V${plotH - h + r} Q${cx - barW / 2},${plotH - h} ${cx - barW / 2 + r},${plotH - h} H${cx + barW / 2 - r} Q${cx + barW / 2},${plotH - h} ${cx + barW / 2},${plotH - h + r} V${plotH} Z`}
                  fill="rgb(var(--muscu))"
                  opacity={current ? 1 : hover === i ? 0.6 : 0.38}
                  style={{ transition: 'opacity 150ms' }}
                />
                {(i % 3 === 0 || current) && (
                  <text x={current ? cx + slot / 2 : cx} y={H - 6} textAnchor={current ? 'end' : 'middle'} className={current ? 'fill-ink text-[11px] font-semibold' : 'fill-ink-3 text-[11px]'}>
                    {current ? 'En cours' : fmtShort(w.start)}
                  </text>
                )}
                <rect
                  x={cx - slot / 2}
                  y={0}
                  width={slot}
                  height={plotH}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`Semaine du ${fmtShort(w.start)} : ${fmt(w.volumeKg)} kg, ${w.sessions} séances`}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                />
              </g>
            );
          })}
          {/* La semaine en cours : valeur au sommet. */}
          {(() => {
            const last = weeks[weeks.length - 1]!;
            const cx = AXIS_W + slot * (weeks.length - 1) + slot / 2;
            return (
              <text x={cx} y={y(last.volumeKg) - 8} textAnchor="middle" className="num fill-ink text-[12px] font-semibold">
                {fmtCompact(last.volumeKg)}
              </text>
            );
          })()}
        </svg>
      )}
      {hover !== null && weeks[hover] && (
        <Tooltip x={AXIS_W + slot * hover + slot / 2} y={y(weeks[hover]!.volumeKg)}>
          <TipValue>{fmt(weeks[hover]!.volumeKg)} kg</TipValue>
          <TipLabel>
            Semaine du {fmtShort(weeks[hover]!.start)} · {weeks[hover]!.sessions} séances
          </TipLabel>
        </Tooltip>
      )}
    </div>
  );
}

function niceStep(raw: number): number {
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}
