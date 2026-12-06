/**
 * Briques communes des écrans de création (séance de muscu, séance
 * d'étirements…). Même principe partout : presque pas de texte, l'étape
 * suivante en grand, et l'action finale toujours visible.
 */

import type { ReactNode } from 'react';
import { ChevronLeft, Plus } from 'lucide-react';

/** Barre du haut : bouton retour rond et titre de l'écran. */
export function EditorTopBar({ onBack, title, right }: { onBack: () => void; title: string; right?: ReactNode }) {
  return (
    <div className="sticky top-0 z-10 flex items-center gap-2 bg-white/95 px-3 py-2 backdrop-blur">
      <button
        type="button"
        onClick={onBack}
        aria-label="Retour"
        className="pressable grid h-10 w-10 shrink-0 place-items-center rounded-full bg-alt text-ink"
      >
        <ChevronLeft size={22} strokeWidth={2.4} />
      </button>
      <p className="min-w-0 flex-1 truncate font-display text-[20px] font-extrabold tracking-[-0.3px]">{title}</p>
      {right}
    </div>
  );
}

/** Gros bloc « + » au milieu d'un écran vide : la seule chose à faire. */
export function AddHero({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pressable pressable-wide flex w-full flex-col items-center gap-3 rounded-card border-2 border-dashed border-accent-border bg-accent-soft px-6 py-10 text-accent"
    >
      <span className="grid h-14 w-14 place-items-center rounded-full bg-accent text-white shadow-[0_6px_16px_-6px_rgba(10,132,255,0.7)]">
        <Plus size={28} strokeWidth={2.6} />
      </span>
      <span className="font-display text-[18px] font-extrabold">{label}</span>
    </button>
  );
}

/**
 * Action finale épinglée juste au-dessus de la barre d'onglets (ou du bas de
 * l'écran) : on ne doit jamais avoir à la chercher.
 */
export function StickyAction({ children }: { children: ReactNode }) {
  return (
    <div className="sticky z-20 px-4 pb-3 pt-2" style={{ bottom: 'var(--dock-h, 0px)' }}>
      {children}
    </div>
  );
}

/** Ombre colorée du bouton principal épinglé. */
export const STICKY_BUTTON = 'min-h-[52px] text-[16px] shadow-[0_8px_20px_-8px_rgba(10,132,255,0.8)]';
