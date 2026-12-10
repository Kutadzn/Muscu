import type { ReactNode } from 'react';

/** Bulle de survol, en verre plus dense : la valeur d'abord, l'etiquette ensuite. */
export function Tooltip({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <div
      role="tooltip"
      className="glass glass-strong pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap !rounded-[16px] px-3.5 py-2.5"
      style={{ left: x, top: y - 12 }}
    >
      {children}
    </div>
  );
}

export function TipValue({ children }: { children: ReactNode }) {
  return <p className="num font-display text-[16px] font-bold leading-tight text-ink">{children}</p>;
}

export function TipLabel({ children }: { children: ReactNode }) {
  return <p className="mt-0.5 text-[12px] text-ink-2">{children}</p>;
}
