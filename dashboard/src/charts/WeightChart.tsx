import { useState } from 'react';
import { Tooltip, TipLabel, TipValue } from '~/components/Tooltip';
import { fmt1, fmtDay, fmtShort, useWidth } from '~/lib';
import type { WeightPoint } from '~/data/derive';

const H = 200;
const AXIS_W = 40;
const BOTTOM = 24;

/**
 * Poids sur 90 jours : les pesees en points, la tendance lissee en trait.
 * Une seule echelle (kg) ; les calories ont leur propre graphique.
 */
export function WeightChart({ points }: { points: WeightPoint[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const values = points.flatMap((p) => (p.kg !== null ? [p.kg, p.trend] : [p.trend]));
  const lo = Math.floor(Math.min(...values));
  const hi = Math.ceil(Math.max(...values));
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const plotW = Math.max(0, width - AXIS_W - 8);
  const plotH = H - BOTTOM;
  const x = (i: number) => AXIS_W + (i / (points.length - 1)) * plotW;
  const y = (v: number) => 6 + (1 - (v - lo) / (hi - lo)) * (plotH - 6);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.trend).toFixed(1)}`).join('');
  const last = points.length - 1;

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - rect.left) / rect.width) * last);
    setHover(Math.max(0, Math.min(last, i)));
  };

  return (
    <div ref={ref} className="relative" style={{ height: H }}>
      {width > 0 && (
        <svg width={width} height={H} role="img" aria-label="Poids des 90 derniers jours et tendance lissée">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={AXIS_W} x2={width - 8} y1={y(t)} y2={y(t)} stroke="rgb(var(--ink) / 0.1)" strokeWidth={1} />
              <text x={AXIS_W - 10} y={y(t)} dy="0.32em" textAnchor="end" className="num fill-ink-3 text-[11px]">
                {t}
              </text>
            </g>
          ))}
          {[...new Set([0, Math.round(last / 3), Math.round((last * 2) / 3), last])].map((i) => (
            <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'} className="fill-ink-3 text-[11px]">
              {fmtShort(points[i]!.date)}
            </text>
          ))}
          {points.map((p, i) =>
            p.kg === null ? null : (
              <circle key={i} cx={x(i)} cy={y(p.kg)} r={2.5} fill="rgb(var(--sante))" opacity={0.45} />
            ),
          )}
          <path d={line} fill="none" stroke="rgb(var(--sante))" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={x(last)} cy={y(points[last]!.trend)} r={4.5} fill="rgb(var(--sante))" stroke="rgb(var(--ring))" strokeWidth={2} />
          {hover !== null && (
            <>
              <line x1={x(hover)} x2={x(hover)} y1={0} y2={plotH} stroke="rgb(var(--ink-3))" strokeOpacity={0.5} strokeWidth={1} />
              <circle cx={x(hover)} cy={y(points[hover]!.trend)} r={4.5} fill="rgb(var(--sante))" stroke="rgb(var(--ring))" strokeWidth={2} />
            </>
          )}
          <rect x={AXIS_W} y={0} width={plotW} height={plotH} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
        </svg>
      )}
      {hover !== null && points[hover] && (
        <Tooltip x={x(hover)} y={y(points[hover]!.trend)}>
          <TipValue>{fmt1(points[hover]!.trend)} kg</TipValue>
          <TipLabel>
            Tendance · {points[hover]!.kg !== null ? `pesée ${fmt1(points[hover]!.kg!)} kg · ` : ''}
            {fmtDay(points[hover]!.date)}
          </TipLabel>
        </Tooltip>
      )}
    </div>
  );
}
