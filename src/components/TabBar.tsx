import { Dumbbell, History, LayoutList, Menu, TrendingUp, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'

interface Tab {
  to: string
  label: string
  icon: LucideIcon
}

const TABS: readonly Tab[] = [
  { to: '/', label: 'Séance', icon: Dumbbell },
  { to: '/programmes', label: 'Programmes', icon: LayoutList },
  { to: '/progres', label: 'Progrès', icon: TrendingUp },
  { to: '/historique', label: 'Historique', icon: History },
  { to: '/plus', label: 'Plus', icon: Menu },
]

interface TabBarProps {
  /** Affiche une pastille sur l'onglet « Plus » (rappel de sauvegarde). */
  moreBadge?: boolean
}

/** Barre d'onglets fixée en bas de l'écran, pensée pour le pouce. */
export function TabBar({ moreBadge = false }: TabBarProps) {
  // Barre flottante en verre, décollée des bords de l'écran
  return (
    <nav className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] z-30 mx-auto max-w-xl rounded-[1.75rem] glass-strong">
      <ul className="mx-auto flex max-w-xl">
        {TABS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              // `end` : l'onglet « / » n'est actif que sur la page d'accueil exacte
              end={to === '/'}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-accent' : 'text-zinc-500 dark:text-zinc-400'
                }`
              }
            >
              <Icon size={24} strokeWidth={2.2} aria-hidden />
              {label}
              {to === '/plus' && moreBadge && (
                <span className="absolute top-1.5 right-[calc(50%-18px)] size-2.5 rounded-full bg-rose-500" />
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
