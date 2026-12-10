import { useLayoutEffect, useRef, useState } from 'react';

const nf = new Intl.NumberFormat('fr-FR');
const nf1 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * Le francais separe les milliers par une espace fine insecable (U+202F),
 * que les polices de l'app dessinent sans largeur : « 15572 ». On la
 * remplace par l'espace insecable ordinaire.
 */
const space = (s: string) => s.replace(/ /g, ' ');

export const fmt = (n: number) => space(nf.format(Math.round(n)));
export const fmt1 = (n: number) => space(nf1.format(n));
/** 18420 -> « 18,4 k », 30000 -> « 30 k » sur un axe. */
export const fmtCompact = (n: number) =>
  n >= 10_000 ? `${space(nf.format(Math.round(n / 100) / 10))} k` : fmt(n);

const DAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const SHORT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const WEEKDAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });

export const fmtDay = (d: Date) => DAY.format(d);
export const fmtShort = (d: Date) => SHORT.format(d);
export const fmtWeekday = (d: Date) => WEEKDAY.format(d).replace('.', '');

export function fmtAgo(d: Date, now: Date): string {
  const days = Math.round((now.getTime() - d.getTime()) / 86_400_000);
  if (days <= 0) return "aujourd'hui";
  if (days === 1) return 'hier';
  if (days < 7) return `il y a ${days} jours`;
  return SHORT.format(d);
}

export const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');

/** Largeur d'un element, suivie : les graphiques se dessinent a la vraie taille. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e?.contentRect.width ?? 0)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}
