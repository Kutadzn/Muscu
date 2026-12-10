import { useWidth } from '~/lib';

/** Tendance d'une statistique : 12 points, le dernier mis en avant. */
export function Sparkline({ values, color, height = 36 }: { values: number[]; color: string; height?: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = 4;
  const x = (i: number) => pad + (i / (values.length - 1)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / (max - min || 1)) * (height - pad * 2);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const last = values.length - 1;
  return (
    <div ref={ref} className="h-9 w-full" aria-hidden>
      {width > 0 && (
        <svg width={width} height={height}>
          <path d={`${d}L${x(last)},${height}L${x(0)},${height}Z`} fill={color} opacity={0.12} />
          <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={x(last)} cy={y(values[last]!)} r={4} fill={color} stroke="rgb(var(--ring))" strokeWidth={2} />
        </svg>
      )}
    </div>
  );
}
