/**
 * Retour discret apres une action reussie : une pastille qui monte au-dessus
 * de la barre d'onglets, dit ce qui vient de se passer, et repart seule.
 *
 * Une seule a la fois : la suivante remplace la precedente, jamais d'empilement.
 * Avec « mouvement reduit », elle apparait et disparait sans glisser (la regle
 * globale de index.css ramene ses transitions a zero).
 */

import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { Check } from 'lucide-react';

interface ToastItem {
  id: number;
  message: string;
  /** Action d'une ligne, typiquement « Annuler ». */
  action?: { label: string; run: () => void };
}

interface ToastState {
  current: ToastItem | null;
  /**
   * Carte a souligner un instant dans une liste, par exemple la seance qu'on
   * vient d'enregistrer, pour que l'oeil la trouve sans la chercher.
   */
  highlightId: string | null;
  show: (message: string, action?: ToastItem['action']) => void;
  dismiss: () => void;
  highlight: (id: string | null) => void;
}

let nextId = 1;

export const useToast = create<ToastState>((set) => ({
  current: null,
  highlightId: null,
  show: (message, action) => set({ current: { id: nextId++, message, action } }),
  dismiss: () => set({ current: null }),
  highlight: (highlightId) => set({ highlightId }),
}));

/** Raccourci hors composant. */
export const toast = (message: string, action?: ToastItem['action']): void =>
  useToast.getState().show(message, action);

export function ToastHost() {
  const current = useToast((s) => s.current);
  const dismiss = useToast((s) => s.dismiss);
  /** Garde la pastille montee le temps de sa sortie. */
  const [shown, setShown] = useState<ToastItem | null>(null);
  const [visible, setVisible] = useState(false);
  /** Survolee ou focalisee : on ne la retire pas sous le doigt ou le lecteur d'ecran. */
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (current) {
      setShown(current);
      // Un battement pour que la transition d'entree parte de l'etat cache.
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }
    setVisible(false);
    setPaused(false);
    const timer = window.setTimeout(() => setShown(null), 220);
    return () => window.clearTimeout(timer);
  }, [current]);

  // Disparition automatique, plus longue quand il y a de quoi annuler.
  useEffect(() => {
    if (!current || paused) return;
    const timer = window.setTimeout(dismiss, current.action ? 6000 : 2600);
    return () => window.clearTimeout(timer);
  }, [current, paused, dismiss]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-40 mx-auto flex max-w-md justify-center px-4"
      style={{ bottom: 'calc(var(--dock-h, 0px) + 8px)' }}
      role="status"
      aria-live="polite"
    >
      {shown && (
        <div
          key={shown.id}
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          className={
            'pointer-events-auto flex min-h-[44px] max-w-full items-center gap-2.5 rounded-pill bg-ink py-1.5 pl-3.5 pr-1.5 text-[15px] font-semibold text-white shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] transition-[opacity,transform] duration-200 ease-out dark:bg-[#2C2C2E] ' +
            (visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0')
          }
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-done text-white">
            <Check size={15} strokeWidth={3} aria-hidden />
          </span>
          <span className="min-w-0 truncate pr-2">{shown.message}</span>
          {shown.action && (
            <button
              type="button"
              onClick={() => {
                shown.action?.run();
                dismiss();
              }}
              className="pressable min-h-[36px] shrink-0 rounded-pill px-3 font-bold text-[#64B5FF]"
            >
              {shown.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
