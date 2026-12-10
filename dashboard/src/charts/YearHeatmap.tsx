import { useMemo, useState } from 'react';
import { useWidth } from '~/lib';
import { Tooltip, TipLabel, TipValue } from '~/components/Tooltip';
import { fmt, fmtDay } from '~/lib';
import type { DayLog } from '~/data/derive';

const GAP = 3;
const LEFT = 28;
const TOP = 20;
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/** Echelle sequentielle a une teinte (bleu muscu), du clair au fonce. */
const LEVELS = [0.22, 0.45, 0.7, 1];

/**
 * L'annee jour par jour : une case par jour, intensite = volume souleve.
 * Colonnes = semaines (lundi en haut).
 */
export function YearHeatmap({ days }: { days: DayLog[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [ref, available] = useWidth<HTMLDivElement>();

  const { cells, thresholds, cols } = useMemo(() => {
    const first = days[0]!.date;
    const offset = (first.getDay() + 6) % 7;
    const cells = days.map((d, i) => ({ ...d, col: Math.floor((i + offset) / 7), row: (i + offset) % 7 }));
    const volumes = days.map((d) => d.volumeKg).filter((v) => v > 0).sort((a, b) => a - b);
    const q = (p: number) => volumes[Math.floor(p * (volumes.length - 1))] ?? 0;
    return { cells, thresholds: [q(0.25), q(0.5), q(0.75)], cols: Math.max(...cells.map((c) => c.col)) + 1 };
  }, [days]);

  const level = (v: number) => (v <= 0 ? -1 : v <= thresholds[0]! ? 0 : v <= thresholds[1]! ? 1 : v <= thresholds[2]! ? 2 : 3);
  // L'annee occupe toute la largeur : la case s'ajuste (entre 10 et 18 px).
  const CELL = Math.max(10, Math.min(18, Math.floor((available - LEFT) / cols) - GAP));
  const width = LEFT + cols * (CELL + GAP);
  const height = TOP + 7 * (CELL + GAP);
  const pos = (c: { col: number; row: number }) => ({ x: LEFT + c.col * (CELL + GAP), y: TOP + c.row * (CELL + GAP) });

  const monthStarts = cells.filter((c) => c.date.getDate() === 1);

  return (
    <div ref={ref} className="relative">
      {available > 0 && (
      <svg width={width} height={height} role="img" aria-label="Séances de l'année, jour par jour">
        {monthStarts.map((c) => (
          <text key={c.date.getMonth()} x={pos(c).x} y={11} className="fill-ink-3 text-[11px]">
            {MONTHS[c.date.getMonth()]}
          </text>
        ))}
        {['L', '', 'M', '', 'V', '', ''].map((d, i) => (
          <text key={i} x={0} y={TOP + i * (CELL + GAP) + CELL - 3} className="fill-ink-3 text-[10px]">
            {d}
          </text>
        ))}
        {cells.map((c, i) => {
          const { x, y } = pos(c);
          const l = c.sessions > 0 ? Math.max(0, level(c.volumeKg)) : -1;
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={CELL}
              height={CELL}
              rx={3}
              fill={l < 0 ? 'rgb(var(--ink) / 0.08)' : 'rgb(var(--muscu))'}
              fillOpacity={l < 0 ? 1 : LEVELS[l]}
              stroke={hover === i ? 'rgb(var(--ink))' : 'none'}
              strokeWidth={1.5}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
            />
          );
        })}
      </svg>
      )}
      {hover !== null && cells[hover] && (
        <Tooltip x={pos(cells[hover]!).x + CELL / 2} y={pos(cells[hover]!).y}>
          <TipValue>{cells[hover]!.sessions > 0 ? `${fmt(cells[hover]!.volumeKg)} kg` : 'Repos'}</TipValue>
          <TipLabel>{fmtDay(cells[hover]!.date)}</TipLabel>
        </Tooltip>
      )}
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-ink-3">
        Moins
        <span className="h-[11px] w-[11px] rounded-[3px]" style={{ background: 'rgb(var(--ink) / 0.08)' }} />
        {LEVELS.map((o) => (
          <span key={o} className="h-[11px] w-[11px] rounded-[3px] bg-muscu" style={{ opacity: o }} />
        ))}
        Plus
      </div>
    </div>
  );
}
