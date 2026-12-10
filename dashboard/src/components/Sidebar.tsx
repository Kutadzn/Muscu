import { BicepsFlexed, CalendarRange, Dumbbell, GitCompareArrows, History, LayoutDashboard, LogOut, Moon, RefreshCw, Salad, Sun, TrendingUp } from 'lucide-react';
import { cx } from '~/lib';

import type { PageId } from '~/route';
export type { PageId };

const NAV: Array<{ id: PageId; label: string; Icon: typeof Dumbbell }> = [
  { id: 'accueil', label: 'Accueil', Icon: LayoutDashboard },
  { id: 'progression', label: 'Progression', Icon: TrendingUp },
  { id: 'muscles', label: 'Muscles', Icon: BicepsFlexed },
  { id: 'historique', label: 'Historique', Icon: History },
  { id: 'nutrition', label: 'Nutrition', Icon: Salad },
  { id: 'croisement', label: 'Croisement', Icon: GitCompareArrows },
  { id: 'programmes', label: 'Programmes', Icon: CalendarRange },
];

/** Le rail de navigation : une lame de verre posee a gauche, detachee des bords. */
export function Sidebar({
  page,
  onPage,
  dark,
  onToggleTheme,
  loadedAt,
  onReload,
  onSignOut,
}: {
  page: PageId;
  onPage: (p: PageId) => void;
  dark: boolean;
  onToggleTheme: () => void;
  loadedAt: number | null;
  onReload: () => void;
  onSignOut: (() => void) | null;
}) {
  return (
    <aside className="glass fixed bottom-5 left-5 top-5 flex w-[236px] flex-col px-4 pb-4 pt-7">
      <div className="mb-10 flex items-center gap-3 px-2">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-muscu text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_8px_18px_-8px_rgb(var(--muscu)/0.8)]">
          <Dumbbell size={19} strokeWidth={2.3} aria-hidden />
        </span>
        <span className="font-display text-[24px] font-bold tracking-[-0.03em]">Muscu</span>
      </div>

      <nav aria-label="Pages" className="flex flex-col gap-1.5">
        {NAV.map(({ id, label, Icon }) => {
          const active = id === page;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onPage(id)}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'flex h-11 items-center gap-3 rounded-full px-4 text-left text-[15px] font-medium transition-colors duration-200',
                active ? 'pill !h-11 !px-4 !font-semibold text-ink' : 'text-ink-2 hover:bg-glass/25 hover:text-ink',
              )}
            >
              <Icon size={18} strokeWidth={active ? 2.3 : 2} aria-hidden className={active ? 'text-muscu' : undefined} />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        {loadedAt !== null && (
          <p className="px-2 text-[13px] leading-snug text-ink-3">
            Données lues à {new Date(loadedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
        <div className="flex items-center gap-2">
          <button type="button" onClick={onReload} className="pill flex-1 justify-center text-ink-2 hover:text-ink">
            <RefreshCw size={15} strokeWidth={2.2} aria-hidden />
            Actualiser
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={dark ? 'Passer en thème clair' : 'Passer en thème sombre'}
            className="pill !w-10 justify-center !p-0 text-ink-2 hover:text-ink"
          >
            {dark ? <Sun size={17} strokeWidth={2.2} /> : <Moon size={17} strokeWidth={2.2} />}
          </button>
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Se déconnecter"
              className="pill !w-10 justify-center !p-0 text-ink-2 hover:text-ink"
            >
              <LogOut size={16} strokeWidth={2.2} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
