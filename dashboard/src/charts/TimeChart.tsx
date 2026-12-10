import { useState, type ReactNode } from 'react';
import { Tooltip, TipLabel, TipValue } from '~/components/Tooltip';
import { fmt1, fmtCompact, fmtShort, useWidth } from '~/lib';

export interface TimePoint {
  at: Date;
  value: number;
}

const AXIS_W = 48;
const BOTTOM = 26;

function niceStep(raw: number): number {
  if (raw <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

/**
 * Serie temporelle generique : en courbe (2 px, points marques) ou en barres
 * (une par jour). Une seule echelle, toujours ; une cible facultative en filet.
 * Survol : la valeur exacte et la date.
 */
export function TimeChart({
  points,
  color,
  height = 260,
  mode = 'line',
  target,
  zeroBased = mode === 'bars',
  format,
  label,
  ariaLabel,
}: {
  points: TimePoint[];
  color: string;
  height?: number;
  mode?: 'line' | 'bars';
  target?: number | null;
  zeroBased?: boolean;
  format: (v: number) => string;
  label?: (p: TimePoint) => ReactNode;
  ariaLabel: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  if (points.length === 0) return null;

  const vals = points.map((p) => p.value).concat(target ?? []);
  let lo = zeroBased ? 0 : Math.min(...vals);
  let hi = Math.max(...vals);
  if (hi === lo) {
    hi += 1;
    lo = zeroBased ? 0 : lo - 1;
  }
  const step = niceStep((hi - lo) / 4);
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let t = lo; t <= hi + step / 2; t += step) ticks.push(Math.round(t * 100) / 100);

  const plotW = Math.max(0, width - AXIS_W - 10);
  const plotH = height - BOTTOM;
  const t0 = points[0]!.at.getTime();
  const t1 = points[points.length - 1]!.at.getTime();
  const span = Math.max(1, t1 - t0);
  const slot = plotW / points.length;
  const x = (i: number) =>
    mode === 'bars'
      ? AXIS_W + slot * i + slot / 2
      : AXIS_W + (points.length === 1 ? plotW / 2 : ((points[i]!.at.getTime() - t0) / span) * plotW);
  const y = (v: number) => 8 + (1 - (v - lo) / (hi - lo)) * (plotH - 8);
  const barW = Math.max(2, Math.min(24, slot - 3));

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left + AXIS_W;
    let best = 0;
    let dist = Infinity;
    points.forEach((_, i) => {
      const d = Math.abs(x(i) - px);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    setHover(best);
  };

  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
  const labelIdx = [0, Math.floor((points.length - 1) / 3), Math.floor(((points.length - 1) * 2) / 3), points.length - 1];

  return (
    <div ref={ref} className="relative" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={AXIS_W} x2={width - 10} y1={y(t)} y2={y(t)} stroke="rgb(var(--ink) / 0.1)" />
              <text x={AXIS_W - 10} y={y(t)} dy="0.32em" textAnchor="end" className="num fill-ink-3 text-[11px]">
                {step < 1 ? fmt1(t) : fmtCompact(t)}
              </text>
            </g>
          ))}
          {[...new Set(labelIdx)].map((i) => (
            <text
              key={i}
              x={x(i)}
              y={height - 6}
              textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}
              className="fill-ink-3 text-[11px]"
            >
              {fmtShort(points[i]!.at)}
            </text>
          ))}
          {mode === 'bars'
            ? points.map((p, i) => {
                const h = plotH - y(p.value);
                if (p.value <= 0) return null;
                const r = Math.min(4, h, barW / 2);
                const x0 = x(i) - barW / 2;
                const top = plotH - h;
                return (
                  <path
                    key={i}
                    d={`M${x0},${plotH} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + barW - r} Q${x0 + barW},${top} ${x0 + barW},${top + r} V${plotH} Z`}
                    fill={color}
                    opacity={hover === i || i === points.length - 1 ? 1 : 0.45}
                  />
                );
              })
            : (
                <>
                  <path d={`${line}L${x(points.length - 1)},${plotH}L${x(0)},${plotH}Z`} fill={color} opacity={0.1} />
                  <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                  {points.length <= 60 &&
                    points.map((p, i) => (
                      <circle key={i} cx={x(i)} cy={y(p.value)} r={3} fill={color} stroke="rgb(var(--ring))" strokeWidth={1.5} />
                    ))}
                </>
              )}
          {target != null && (
            <g>
              <line
                x1={AXIS_W}
                x2={width - 10}
                y1={y(target)}
                y2={y(target)}
                stroke="rgb(var(--ink) / 0.55)"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
              <text x={width - 12} y={y(target) - 6} textAnchor="end" className="fill-ink-2 text-[11px] font-semibold">
                Cible {format(target)}
              </text>
            </g>
          )}
          {hover !== null && mode === 'line' && (
            <>
              <line x1={x(hover)} x2={x(hover)} y1={0} y2={plotH} stroke="rgb(var(--ink) / 0.3)" />
              <circle cx={x(hover)} cy={y(points[hover]!.value)} r={5} fill={color} stroke="rgb(var(--ring))" strokeWidth={2} />
            </>
          )}
          <rect
            x={AXIS_W}
            y={0}
            width={plotW}
            height={plotH}
            fill="transparent"
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
      )}
      {hover !== null && points[hover] && (
        <Tooltip x={x(hover)} y={y(points[hover]!.value)}>
          <TipValue>{format(points[hover]!.value)}</TipValue>
          <TipLabel>{label ? label(points[hover]!) : fmtShort(points[hover]!.at)}</TipLabel>
        </Tooltip>
      )}
    </div>
  );
}
