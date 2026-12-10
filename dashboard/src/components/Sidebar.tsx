import {
  BicepsFlexed,
  CalendarRange,
  Dumbbell,
  FileText,
  GitCompareArrows,
  History,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Salad,
  Search,
  Settings,
  Sun,
  TrendingUp,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '~/lib';
import { usePrefs } from '~/prefs';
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
  { id: 'bilan', label: 'Bilan du mois', Icon: FileText },
];

export const SIDEBAR_W = 236;
export const SIDEBAR_W_COLLAPSED = 76;

/**
 * Le rail de navigation : une lame de verre posee a gauche, detachee des
 * bords. Repliee, elle ne garde que les icones (le nom apparait au survol).
 */
export function Sidebar({
  page,
  onPage,
  loadedAt,
  live,
  onReload,
  onSearch,
}: {
  page: PageId;
  onPage: (p: PageId) => void;
  loadedAt: number | null;
  live: boolean;
  onReload: () => void;
  onSearch: () => void;
}) {
  const { prefs, dark, set, collapsed: c, narrow } = usePrefs();

  return (
    <aside
      className={cx(
        'glass fixed bottom-5 left-5 top-5 z-40 flex flex-col pb-4 pt-6 transition-[width] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] print:hidden',
        c ? 'px-3' : 'px-4',
      )}
      style={{ width: c ? SIDEBAR_W_COLLAPSED : SIDEBAR_W }}
    >
      <div className={cx('mb-7 flex items-center', c ? 'flex-col gap-3' : 'justify-between gap-3 pl-2')}>
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muscu text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_8px_18px_-8px_rgb(var(--muscu)/0.8)]">
            <Dumbbell size={19} strokeWidth={2.3} aria-hidden />
          </span>
          {!c && <span className="font-display text-[24px] font-bold tracking-[-0.03em]">Muscu</span>}
        </div>
        {!narrow && (
          <RailButton
            label={c ? 'Déplier la barre' : 'Replier la barre'}
            onClick={() => set({ collapsed: !prefs.collapsed })}
            collapsed
          >
            {c ? <PanelLeftOpen size={18} strokeWidth={2.1} /> : <PanelLeftClose size={18} strokeWidth={2.1} />}
          </RailButton>
        )}
      </div>

      <button
        type="button"
        onClick={onSearch}
        aria-label="Rechercher"
        title={c ? 'Rechercher (Ctrl K)' : undefined}
        className={cx(
          'field mb-5 flex !h-10 items-center gap-2.5 text-left text-[14px] text-ink-3 transition-colors hover:text-ink-2',
          c ? 'justify-center !px-0' : '!px-3.5',
        )}
      >
        <Search size={16} strokeWidth={2.2} aria-hidden className="shrink-0" />
        {!c && (
          <>
            <span className="flex-1">Rechercher</span>
            <kbd className="rounded-[6px] bg-ink/[0.07] px-1.5 py-0.5 font-sans text-[11px] font-semibold text-ink-3">Ctrl K</kbd>
          </>
        )}
      </button>

      <nav aria-label="Pages" className="flex flex-col gap-1">
        {NAV.map(({ id, label, Icon }) => (
          <NavItem key={id} active={id === page} collapsed={c} label={label} onClick={() => onPage(id)}>
            <Icon size={18} strokeWidth={id === page ? 2.3 : 2} aria-hidden className={id === page ? 'text-muscu' : undefined} />
          </NavItem>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        <NavItem active={page === 'reglages'} collapsed={c} label="Réglages" onClick={() => onPage('reglages')}>
          <Settings size={18} strokeWidth={page === 'reglages' ? 2.3 : 2} aria-hidden className={page === 'reglages' ? 'text-muscu' : undefined} />
        </NavItem>
        {!c && loadedAt !== null && (
          <p className="flex items-center gap-2 px-2 text-[13px] leading-snug text-ink-3">
            {live && <span className="h-2 w-2 shrink-0 rounded-full bg-up shadow-[0_0_0_3px_rgb(var(--up)/0.2)]" aria-hidden />}
            {live ? 'En direct · ' : 'Lu à '}
            {new Date(loadedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
        <div className={cx('flex items-center gap-2', c && 'flex-col')}>
          {c ? (
            <RailButton label="Actualiser" onClick={onReload} collapsed>
              <RefreshCw size={16} strokeWidth={2.2} />
            </RailButton>
          ) : (
            <button type="button" onClick={onReload} className="pill flex-1 justify-center text-ink-2 hover:text-ink">
              <RefreshCw size={15} strokeWidth={2.2} aria-hidden />
              Actualiser
            </button>
          )}
          <RailButton
            label={dark ? 'Passer en thème clair' : 'Passer en thème sombre'}
            onClick={() => set({ theme: dark ? 'clair' : 'sombre' })}
            collapsed
          >
            {dark ? <Sun size={17} strokeWidth={2.2} /> : <Moon size={17} strokeWidth={2.2} />}
          </RailButton>
        </div>
      </div>
    </aside>
  );
}

function NavItem({
  active,
  collapsed,
  label,
  onClick,
  children,
}: {
  active: boolean;
  collapsed: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={cx(
        'flex h-11 items-center gap-3 rounded-full text-left text-[15px] font-medium transition-colors duration-200',
        collapsed ? 'justify-center px-0' : 'px-4',
        active ? 'pill !h-11 !font-semibold text-ink' : 'text-ink-2 hover:bg-glass/25 hover:text-ink',
        active && (collapsed ? '!px-0' : '!px-4'),
      )}
    >
      {children}
      {!collapsed && <span className="truncate">{label}</span>}
    </button>
  );
}

function RailButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  collapsed?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="pill !w-10 shrink-0 justify-center !p-0 text-ink-2 hover:text-ink"
    >
      {children}
    </button>
  );
}
