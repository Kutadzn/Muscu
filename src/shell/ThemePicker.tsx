/**
 * Choix du thème (Automatique / Clair / Sombre), repris de l'ancien Muscu.
 * Vaut pour les trois sections ; affiché dans Profil > Réglages.
 */

import { Moon, Smartphone, Sun, type LucideIcon } from 'lucide-react';
import { cx } from '@/ui/primitives';
import { useTheme, type ThemePref } from './theme';

const OPTIONS: ReadonlyArray<{ id: ThemePref; label: string; Icon: LucideIcon }> = [
  { id: 'auto', label: 'Automatique', Icon: Smartphone },
  { id: 'clair', label: 'Clair', Icon: Sun },
  { id: 'sombre', label: 'Sombre', Icon: Moon },
];

export default function ThemePicker() {
  const { pref, setPref } = useTheme();
  return (
    <div className="px-4 py-3">
      <p className="text-[15px] font-semibold">Thème</p>
      <div role="radiogroup" aria-label="Thème" className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-alt p-1">
        {OPTIONS.map(({ id, label, Icon }) => {
          const selected = id === pref;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setPref(id)}
              className={cx(
                'pressable flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 transition-colors duration-200',
                selected ? 'bg-white text-accent shadow-sm dark:bg-[#636366] dark:text-white' : 'text-ink-2',
              )}
            >
              <Icon size={17} strokeWidth={2.3} />
              <span className="font-display text-[13px] font-extrabold">{label}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[13px] leading-snug text-ink-3">
        Automatique suit le réglage de ton téléphone. Vaut pour Muscu, Santé et Étirements.
      </p>
    </div>
  );
}
